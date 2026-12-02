import importlib.util, tempfile, unittest, json, zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('acquire',Path(__file__).with_name('travel-acquire-v676.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Test(unittest.TestCase):
 def test_conversion(self):
  with tempfile.TemporaryDirectory() as d:
   a,b=Path(d)/'cog.zip',Path(d)/'geo.json'
   with zipfile.ZipFile(a,'w') as z:z.writestr('v_commune_2026.csv','TYPECOM,COM,LIBELLE\nCOM,01001,Fixture\nCOMD,01001,Delegated\n')
   f={'type':'Feature','properties':{'INSEE_COM':'01001'},'geometry':{'type':'Polygon','coordinates':[[[4,45],[5,45],[5,46],[4,46],[4,45]]]}}
   b.write_text(json.dumps({'type':'FeatureCollection','features':[f]}))
   run=lambda:m.convert(a,b,m.digest(a.read_bytes()),m.digest(b.read_bytes()))
   self.assertEqual(run()['positions'][0]['code'],'01001');self.assertEqual(run()['missing'],[])
   with self.assertRaises(ValueError):m.convert(a,b,'0'*64,m.digest(b.read_bytes()))
   b.write_text(json.dumps({'type':'FeatureCollection','features':[f,f]}))
   with self.assertRaises(ValueError):run()
if __name__=='__main__':unittest.main()
