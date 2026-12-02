import csv, hashlib, io, json, re, zipfile
from pathlib import Path
from shapely.geometry import shape

def digest(data):
    return hashlib.sha256(data).hexdigest()

def checked(path, expected):
    data = Path(path).read_bytes()
    if digest(data) != expected:
        raise ValueError('Source digest mismatch')
    return data

def convert(cog, geometry, cog_sha, geometry_sha):
    raw = checked(cog, cog_sha)
    if zipfile.is_zipfile(io.BytesIO(raw)):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            entries = [x for x in z.infolist() if Path(x.filename).name == 'v_commune_2026.csv']
            if len(entries) != 1 or entries[0].file_size > 20_000_000:
                raise ValueError('Invalid COG archive')
            raw = z.read(entries[0])
    reader = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))
    if not {'TYPECOM','COM','LIBELLE'} <= set(reader.fieldnames or []):
        raise ValueError('Invalid COG schema')
    refs = {}
    for r in reader:
        if r['TYPECOM'] != 'COM':
            continue
        code, label = r['COM'], r['LIBELLE']
        if not re.fullmatch(r'(?:[0-9]{5}|2[AB][0-9]{3})',code) or not label.strip() or code in refs:
            raise ValueError('Invalid or duplicate commune')
        refs[code] = dict(code=code,country='FR',label=label)
    data = json.loads(checked(geometry, geometry_sha))
    if data.get('type') != 'FeatureCollection' or 'crs' in data:
        raise ValueError('Expected normalized WGS84 GeoJSON')
    positions, seen = [], set()
    for f in data['features']:
        code = f['properties']['INSEE_COM']
        if code in seen:
            raise ValueError('Duplicate geometry code')
        seen.add(code)
        if code not in refs:
            continue
        g = shape(f['geometry'])
        if g.geom_type not in ('Polygon','MultiPolygon') or not g.is_valid or g.is_empty or g.area <= 0:
            raise ValueError('Invalid geometry')
        x0,y0,x1,y1 = g.bounds
        if not (-180 <= x0 <= x1 <= 180 and -90 <= y0 <= y1 <= 90):
            raise ValueError('Invalid WGS84 bounds')
        p = g.representative_point()
        positions.append(dict(code=code,latitude=p.y,longitude=p.x,source='IGN-ADMIN-EXPRESS-COG'))
    return dict(reference=list(refs.values()),positions=positions,missing=sorted(set(refs)-seen),unmatched=sorted(seen-set(refs)))
