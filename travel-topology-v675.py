import json, sys
from shapely.geometry import shape
from shapely.strtree import STRtree

def validate(features):
    geometries = []
    for i, feature in enumerate(features):
        g = shape(feature['geometry'])
        if g.geom_type not in ('Polygon', 'MultiPolygon') or g.is_empty or not g.is_valid or g.area <= 0:
            raise ValueError(f'Invalid topology at feature {i}')
        geometries.append(g)
    tree = STRtree(geometries)
    for i, g in enumerate(geometries):
        for j in tree.query(g, predicate='intersects'):
            if j > i and g.relate_pattern(geometries[j], 'T********'):
                raise ValueError(f'Interior overlap {i}/{j}')
    return len(geometries)

if __name__ == '__main__':
    try:
        print(json.dumps({'validated': validate(json.load(sys.stdin))}))
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
