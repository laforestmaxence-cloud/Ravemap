from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2]
out=root/'native'/'assets'
out.mkdir(exist_ok=True)
icon=Image.open(root/'icons'/'ravemap-512.png').convert('RGB')
icon.resize((1024,1024),Image.Resampling.LANCZOS).save(out/'icon-only.png')
splash=Image.new('RGB',(2732,2732),'#fff3e9')
splash.paste(icon.resize((560,560),Image.Resampling.LANCZOS),(1086,1086))
splash.save(out/'splash.png')
splash.save(out/'splash-dark.png')
print('Generated 1024px icon and 2732px Sunset splash sources')
