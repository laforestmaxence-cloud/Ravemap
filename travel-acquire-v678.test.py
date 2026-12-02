import importlib.util, tempfile, unittest, json
from pathlib import Path
spec=importlib.util.spec_from_file_location('acquire',Path(__file__).with_name('travel-acquire-v676.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Conversion(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
  self.a=Path(self.tmp.name)/'cog.csv';self.b=Path(self.tmp.name)/'geo.json'
  self.a.write_text('TYPECOM,COM,LIBELLE\nCOM,2A001,Fixture\nCOM,01001,Other\n')
  self.f={'type':'Feature','properties':{'INSEE_COM':'2A001'},'geometry':{'type':'Polygon','coordinates':[[[4,45],[8,45],[8,49],[4,49],[4,45]],[[5,46],[7,46],[7,48],[5,48],[5,46]]]}}
 def run_convert(self,features):
  self.b.write_text(json.dumps({'type':'FeatureCollection','features':features}));return m.convert(self.a,self.b,m.digest(self.a.read_bytes()),m.digest(self.b.read_bytes()))
 def test_hole_and_missing(self):
  from shapely.geometry import Point,shape
  r=self.run_convert([self.f]);p=r['positions'][0];self.assertTrue(shape(self.f['geometry']).contains(Point(p['longitude'],p['latitude'])));self.assertEqual(r['missing'],['01001'])
 def test_duplicate_reference(self):
  self.a.write_text('TYPECOM,COM,LIBELLE\nCOM,2A001,A\nCOM,2A001,B\n');self.assertRaises(ValueError,self.run_convert,[self.f])
 def test_projected_coordinates_rejected(self):
  self.f['geometry']['coordinates']=[[[400000,450000],[400001,450000],[400001,450001],[400000,450001],[400000,450000]]];self.assertRaises(ValueError,self.run_convert,[self.f])
if __name__=='__main__':unittest.main()
