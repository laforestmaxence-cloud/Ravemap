from pathlib import Path
import sys, plistlib, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
platform=sys.argv[1]
if platform=='android':
 p=root/'android/app/src/main/AndroidManifest.xml'
 ns='http://schemas.android.com/apk/res/android'
 ET.register_namespace('android',ns)
 t=ET.parse(p); r=t.getroot()
 for permission in ['ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION']:
  name='android.permission.'+permission
  if not any(x.get('{'+ns+'}name')==name for x in r.findall('uses-permission')):
   ET.SubElement(r,'uses-permission',{'{'+ns+'}name':name})
 app=r.find('application');app.set('{'+ns+'}usesCleartextTraffic','false')
 t.write(p,encoding='utf-8',xml_declaration=True)
elif platform=='ios':
 p=root/'ios/App/App/Info.plist'
 d=plistlib.loads(p.read_bytes())
 reason='Ta position sert uniquement à rechercher des sorties autour de toi lorsque tu le demandes.'
 d['NSLocationWhenInUseUsageDescription']=reason
 d['NSLocationAlwaysAndWhenInUseUsageDescription']=reason
 p.write_bytes(plistlib.dumps(d))
else: raise SystemExit('Unsupported platform')
