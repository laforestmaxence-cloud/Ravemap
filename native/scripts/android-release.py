from pathlib import Path
import os,re
p=Path(__file__).resolve().parents[1]/'android/app/build.gradle'
s=p.read_text()
n=int(os.environ['BUILD_NUMBER'])
if not 1<=n<1000000: raise ValueError('Invalid build number')
s,a=re.subn(r'\bversionCode\s+\d+',f'versionCode {3204000+n}',s,count=1)
s,b=re.subn(r'\bversionName\s+["\'][^"\']+["\']','versionName "32.4.0"',s,count=1)
if a!=1 or b!=1: raise ValueError('Gradle version fields not found')
p.write_text(s)
