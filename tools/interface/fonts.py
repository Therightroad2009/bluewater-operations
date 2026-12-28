# Makes game/ui/identity/fonts.css from the original fonts in assets/fonts: python3 tools/interface/fonts.py   (needs fonttools and brotli)
# Only the letters a Latin-script interface needs are kept, all weights from 400 to 700. The fonts are written into the style sheet itself: then they
# are there before the first picture, work from a plain folder, and nothing is loaded from the internet.
import base64,io,os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as fix
from fontTools import subset
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
# Basic Latin, Latin-1, Latin Extended-A, dashes, quotes, bullets, arrows, minus, infinity, about, not equal, less or equal
KEEP=[*range(0x20,0x7f),*range(0xa0,0x180),0x2010,0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x2032,0x2033,*range(0x2190,0x2194),0x2212,0x221e,0x2248,0x2260,0x2264,0x2265,0x26a0]
# The boxes of the interface were made for a font whose signs are .5498 of the font size wide (Consolas). The technical font is scaled to exactly
# that width, and both fonts report the same height, so no box changes its size.
WIDE=.54980;UP,DOWN=.9199,.2510
def pack(src,name,limits,size=1):
 f=fix(TTFont(os.path.join(ROOT,'assets','fonts',src)),limits);b=io.BytesIO();f.save(b);b.seek(0);f=TTFont(b);o=subset.Options();o.layout_features=['kern','liga','calt','mark','mkmk','ccmp','locl','tnum','zero','case'] if name!='SSC Mono' else ['mark','mkmk','ccmp','locl','zero'];o.flavor='woff2';o.name_IDs=[0,1,2,3,4,5,6,13,14]
 have=set(f.getBestCmap());print(name,'missing:',' '.join(f'U+{c:04X}' for c in KEEP if c not in have))
 s=subset.Subsetter(o);s.populate(unicodes=KEEP);s.subset(f)
 if size is None:size=WIDE/(f['hmtx']['zero'][0]/f['head'].unitsPerEm)
 b=io.BytesIO();f.flavor='woff2';f.save(b);d=b.getvalue();print(name,len(d)//1024,'KB, scaled to',round(size*100,3),'%')
 return f"@font-face{{font-family:'{name}';font-weight:400 700;font-display:block;size-adjust:{size*100:.3f}%;ascent-override:{UP*100/ADJ(size):.3f}%;descent-override:{DOWN*100/ADJ(size):.3f}%;line-gap-override:0%;src:url(data:font/woff2;base64,{base64.b64encode(d).decode()}) format('woff2')}}\n"
ADJ=lambda s:s # browsers scale the two heights along with the letters
css="/* Made by tools/interface/fonts.py. SSC Sans: Saira, Copyright 2020 The Saira Project Authors. SSC Mono: JetBrains Mono, Copyright 2020 The JetBrains Mono Project Authors.\n   Both under the SIL Open Font License 1.1, which allows use inside a sold game: see FONT-LICENSES.txt. */\n"
css+=pack('Saira.ttf','SSC Sans',{'wdth':90,'wght':(400,700)})
css+=pack('JetBrainsMono.ttf','SSC Mono',{'wght':(400,700)},None)
P=os.path.join(ROOT,'game','ui','identity');open(os.path.join(P,'fonts.css'),'w').write(css)
lic=lambda n:open(os.path.join(ROOT,'assets','fonts',n)).read().strip()
open(os.path.join(P,'FONT-LICENSES.txt'),'w').write('Fonts of the interface\n\nSaira\n'+lic('Saira-OFL.txt')+'\n\n----------------------------------------\n\nJetBrains Mono\n'+lic('JetBrainsMono-OFL.txt')+'\n')
