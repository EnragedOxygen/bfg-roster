from pathlib import Path
import re,json,sys
from xml.etree import ElementTree as ET
out=Path('docs')
root=Path(sys.argv[1])
import pymupdf
pdf=pymupdf.open(sys.argv[2])
pages=[p.get_text() for p in pdf]
weapons={}
nr={}
for f in sorted([*root.glob('*.gst'),*root.glob('*.cat')]):
 if 'Heresy' in f.name:continue
 r=ET.parse(f).getroot()
 for e in r.findall('.//{*}selectionEntry'):
  if e.get('type') not in ['model','unit']:continue
  name=e.get('name')
  if not name:continue
  cost=e.find('./{*}costs/{*}cost')
  nr[e.get('id')]=[f.stem if f.suffix=='.cat' else 'Imperium',name,int(float(cost.get('value'))) if cost is not None else None]
stats={}
for p in range(98,345):
 s=pages[p-1]
 for k,raw in enumerate(re.split(r'TYPE\s*/\s*HITS\s+SPEED\s+TURNS\s+SHIELDS\s+ARMOUR\s+(?:TURRETS|SPORES)\s+',s)[1:]):
  a=re.split(r'\s+ARMAMENT\b',raw,maxsplit=1)
  row=[' '.join(l.split()) for l in a[0].strip().splitlines() if l.strip()]
  if p in [276,277,278,281] and len(row)==8:row[4:7]=[' / '.join(row[4:7])]
  if p in [240,302]:continue
  if len(row)!=6:
   print(p,k,str(row)[:90])
   continue
  key=str(p)+('bcd'[k-1] if k else '')
  stats[key]=row
  raw=raw.split("TYPE/HITS")[0]
  if 'FIRE ARC' not in raw:continue
  fields=[s.strip() for s in raw.split('FIRE ARC')[1].splitlines() if s.strip()]
  weapons[key]=[]
  while len(fields)>=4:
   if fields[0].lower().startswith(('points shown','one ','choose ','up to ','in addition','or ','optional ','alternatively')):
    fields.pop(0)
    continue
   if len(fields[0])>48:break
   if fields[1]=='OR' and p==275:
    fields[:9]=[fields[i] for i in [0,3,5,7,2,4,6,8]]
   if fields[1] in ['Battery','Cannon','Cannons','Bay','Launcher','Claws','Cannonss','Batteries','Launchers','Turrets','Torpedoes','Array','Bays','Bombardment Cannon','Gun','Hooks','Whip','Lance','Gun Decks','Gun Deck','Batteries']:fields[0:2]=[' '.join(fields[0:2])]
   while len(fields)>=5 and 'cm' in fields[1] and 'cm' in fields[2]:fields[1:3]=[' / '.join(fields[1:3])]
   if fields[2].endswith('/') and len(fields)>4:fields[2:4]=[' '.join(fields[2:4])]
   if fields[3].endswith('/') and len(fields)>4:fields[3:5]=[''.join(fields[3:5])]
   if not re.match(r'^(Front|All |L/F|F/R|Right|Left|-|F/L|L/R|Rear|Dorsal|Special|360|L/F/R)',fields[3],re.I):
    break
   weapons[key].append(fields[:4]);fields=fields[4:]
for var,obj in [('NR_SHIPS',nr),('PROFILES',stats),('WEAPONS',weapons)]:
 with (out/'ships.js').open('w' if var=='NR_SHIPS' else 'a',encoding='utf8') as w:
  w.write('const '+var+' = '+json.dumps(obj,ensure_ascii=False,indent=None).replace('], "','],\n"')+';\n')
print(len(stats),len(nr))
