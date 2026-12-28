from score import *
def grey_seas():
    p=Piece('Grey_Seas','Grey Seas',50,4,'C minor (Dorian)',hall2=7.5)
    i=p.sec('intro','Cm9|%|Fadd9/C|%')
    a=p.sec('A','Cm9|Fadd9/C|Cm9|Ebmaj9|Abmaj9|Bb69|Cm9|%')
    b=p.sec('B','Fm9|%|Cm9/Eb|%|Abmaj9|Ebmaj9/G|Fm9|G7sus')
    c=p.sec('C','Abmaj9|Bb69|Gm7|Cm9|Fm9|Ebmaj9/G|Abmaj9|Bbsus2')
    o=p.sec('coda','Cm9|Fadd9/C|Cm9|Fadd9/C|C5|%')
    p.set('bell',db=-6);p.pads((0,p.bars),'dark',rng=((48,58),(53,64),(58,70),(63,75)),g=1.25);p.dyn('pad',(0,-28),(2,-1),(12,-2),(20,0),(28,0),(34,-6))
    p.pads((4,30),'air',rng=((55,67),(60,72),(67,79),(72,84)),bus='pad2',top=False);p.dyn('pad2',(4,-16),(7,-4),(18,-8),(24,-3),(30,-12))
    p.sub((2,30),.9);p.dyn('sub',(2,-18),(5,-3),(28,-3),(31,-20))
    p.line('vbow',1,'G5:4 | r:4 | D5:4 | r:4 | r:4 | G5:4 | r:4 | F5:4 | r:4 | r:4 | D5:4',.35)
    p.line('cello',a[0],'C3:3 D3:1 | A3:3 G3:1 | Eb3:2 D3:2 | G3:4 | C4:3 Bb3:1 | D4:2 G3:2 | Eb3:3 D3:1 | C3:4',.45)
    p.dyn('vc',(4,-2),(12,0),(28,-2),(34,-8))
    p.strings(b,.32,rng=((48,59),(53,65),(58,70),(63,75)),att=1.5);p.strings(c,.42,rng=((45,57),(53,65),(60,72),(65,77)),att=1.1);p.strings(o,.26,rng=((48,59),(53,65),(58,70),(63,75)),att=1.6)
    p.dyn('str',(12,-26),(15,-8),(20,-3),(25,1),(28,-4),(34,-14))
    p.low((8,12),.3);p.low(b,.36);p.low(c,.42);p.low(o,.28);p.dyn('low',(8,-18),(12,-4),(20,0),(26,1),(28,-5),(34,-14))
    p.line('clar',b[0],'r:2 C4:1 D4:1 | Eb4:3 G4:1 | F4:2 Eb4:2 | D4:4 | r:1 C4:1 Eb4:1 G4:1 | Bb4:3 F4:1 | G4:2 Eb4:2 | D4:4',.4,pan=-.1);p.dyn('wood',(12,0),(28,-1))
    p.line('horn',c[0],'Eb4:3 D4:1 | F4:3 D4:1 | Bb3:4 | C4:2 D4:2 | G4:3 F4:1 | D4:2 Bb3:2 | C4:4 | D4:4',.38);p.dyn('horn',(20,-2),(24,1),(28,-4))
    p.arp(b,['0 . . . 3 . 4 .','0 . . 3 . . 5 .'],vel=.2,ring=1.8);p.arp(c,['0 . 3 . 4 . 3 .'],vel=.23,ring=1.4)
    p.line('piano',a[0]+1,'r:3 C5:1 | r:4 | r:2 Bb4:1 F5:1 | r:4 | r:3 G5:1 | r:2 D5:2',.24,ring=6)
    p.line('piano',o[0],'r:1 D5:1 G5:2 | r:4 | r:1 Eb5:1 D5:2 | r:2 A4:2 | C3+G3+D4:4',.25,ring=6)
    p.line('clar',o[0]+1,'A4:3 G4:1 | Eb4:4 | r:4 | D4:4',.3,pan=-.1)
    return p
def approaching_weather():
    p=Piece('Approaching_Weather','Approaching Weather',72,5,'E minor',hall2=6)
    i=p.sec('intro','Em9|%|%|%')
    a=p.sec('A','Em9|%|Cmaj7#11/E|%|Em9|%|Am9|%')
    b=p.sec('B','Cmaj9|%|Am9|%|F#m7b5|%|Bm7|%')
    c=p.sec('C','Em9|D69|Cmaj9|G/B|Am9|Em9/G|Fmaj7#11|Bm7')
    d=p.sec('D','Em9|%|Cmaj7#11/E|%|Am9|%|Bsus4|%')
    o=p.sec('coda','Em9|%|Cmaj7#11/E|%|Em9|%')
    p.pads((0,p.bars),'dark',rng=((48,59),(54,66),(59,71),(64,76)),g=1.2);p.dyn('pad',(0,-26),(3,-2),(20,0),(28,-3),(36,-3),(42,-9))
    p.pads((12,36),'warm',rng=((55,67),(60,72),(66,78),(71,83)),bus='pad2');p.dyn('pad2',(12,-16),(18,-3),(28,0),(36,-12))
    p.sub((4,38),1.);p.dyn('sub',(4,-14),(8,-2),(28,0),(38,-16))
    # the pulse: plucked cellos in fives, never on every beat
    def pulse(s,v,pats):
        for k,bar in enumerate(range(*s)):
            for b in pats[k%len(pats)]:
                b_=chord(p.at(bar*p.bb+b[0]))[1];m=next(q for q in range(36,48) if q%12==b_)+b[1];p.n('pizz','cpizz',m,bar*p.bb+b[0],1.6,v+(.08 if b[0]==0 else 0)+p.r.normal(0,.03),late=p.r.normal(.004,.008),pan=0)
    P1=[[(0,0),(3,7)],[(0,0),(1.5,12),(3,7)],[(0,0),(3,7)],[(0,0),(2.5,12),(4,7)]]
    P2=[[(0,0),(1.5,7),(3,12),(4,7)],[(0,0),(1.5,12),(3,7),(4.5,12)]]
    pulse(a,.34,P1);pulse(b,.4,P2);pulse(c,.46,P2);pulse(d,.36,P1);pulse((36,40),.26,[[(0,0)],[(0,0),(3,7)]])
    p.dyn('pizz',(4,-8),(8,-2),(20,1),(28,-3),(36,-9))
    p.strings(a,.24,parts=('ctrem','ctrem','vtrem','vtrem'),bus='trem',att=2.,rng=((47,59),(52,64),(59,71),(64,76)));p.strings(b,.3,parts=('ctrem','ctrem','vtrem','vtrem'),bus='trem',att=1.6,rng=((47,59),(52,64),(60,72),(66,78)));p.strings(d,.26,parts=('ctrem','ctrem','vtrem','vtrem'),bus='trem',att=1.6,rng=((47,59),(52,64),(59,71),(64,76)))
    p.dyn('trem',(4,-26),(8,-6),(12,-10),(16,-2),(19,-5),(28,-6),(33,-3),(36,-20))
    p.strings(c,.46,att=.6);p.strings((36,42),.28,att=1.6);p.dyn('str',(20,-4),(22,0),(26,2),(28,-12),(36,-14),(38,-9),(42,-18))
    p.low((12,28),.42);p.low((28,42),.34);p.dyn('low',(12,-9),(20,0),(27,2),(29,-5),(42,-15))
    p.line('horn',a[0]+2,'r:2 B3:3 | E4:4 F#4:1 | B3:5 | r:5 | r:2 C4:3 | B3:3 E4:2',.34);p.line('horn',b[0],'G4:3 E4:2 | D4:5 | C4:3 E4:2 | B3:5 | A3:3 C4:2 | E4:5 | D4:3 F#4:2 | B3:5',.42)
    p.line('horn',c[0],'B3:5 | A3:3 E4:2 | G4:5 | D4:5 | C4:3 E4:2 | F#4:5 | E4:3 C4:2 | D4:5',.44);p.dyn('horn',(6,-5),(12,-3),(20,0),(27,0))
    p.line('violins',c[0],'G5:3 F#5:2 | B5:3 A5:2 | E5:3 D5:2 | G5:5 | B5:3 C6:2 | B5:3 G5:2 | A5:3 E5:2 | F#5:5',.5,pan=-.3)
    p.line('clar',d[0],'r:2 G4:3 | F#4:3 B4:2 | E4:5 | r:5 | r:2 C5:3 | B4:3 G4:2 | E4:5 | F#4:5',.36,pan=-.1);p.dyn('wood',(28,-1))
    p.arp(b,['0 . . 3 . . 4 . 3 .','. . 3 . 5 . . 4 . .'],vel=.22,ring=1.3);p.arp(c,['0 3 4 . 5 4 . 3 4 .'],vel=.26);p.arp(d,['. . . 4 . . 5 . . .','. . 3 . . . . 4 . .'],vel=.2,ring=2)
    p.line('piano',0,'r:3 B4:2 | r:5 | r:2 F#5:3 | r:5',.24,ring=7);p.line('piano',o[0],'r:3 B4:2 | F#5:5 | r:3 E5:2 | B4:5 | r:2 G5:3 | E3+B3+F#4:5',.24,ring=7)
    p.roll(11,5,40,.5);p.roll(18.4,8,36,.75);p.roll(26.5,7,40,.7);p.cym(20,.55);p.cym(12,.25)
    return p
def endless_blue():
    p=Piece('Endless_Blue','Endless Blue',46,4,'E major (Lydian)',hall1=3.2,hall2=9,rit=.85)
    s=p.sec('one','Emaj9|%|%|%|Amaj7#11/E|%|%|%');q=p.sec('two','C#m9|%|%|%|Amaj9|%|%|%');u=p.sec('three','F#m9|%|B69|%|Emaj9|%|Amaj7#11/E|%');w=p.sec('four','C#m9|%|Amaj9|%|Emaj9|%|%|%|Eadd9|%')
    p.pads((0,p.bars),'warm',att=5,rel=7,rng=((44,56),(52,64),(59,71),(66,78)));p.pads((0,p.bars),'glow',att=6,rel=8,bus='pad2',rng=((59,71),(66,78),(71,83),(78,90)))
    p.pads((8,30),'air',att=6,rel=8,bus='pad2',rng=((56,68),(63,75),(68,80),(75,87)),g=.8)
    p.sub((2,p.bars-2),.9);p.dyn('sub',(2,-18),(6,-4),(28,-4),(32,-18))
    p.dyn('pad',(0,-26),(3,0),(9,-3),(13,0),(18,-3),(22,1),(27,-2),(34,-5));p.dyn('pad2',(0,-20),(5,-2),(10,0),(15,-4),(21,1),(28,-3),(34,-4))
    # four players, each with a cycle of its own length: the pattern as a whole never comes back
    N=p.bars*p.bb
    for ins,bus,cyc,off,tones,v in[('vibes','bell',11,6,(1,3,2,4),.3),('piano','piano',17,9,(5,3,6,4),.27),('chime','bell',23,15,(2,1,3),.3),('harp','harp',29,21,(4,6,5),.26)]:
        b=off;k=0
        while b<N-6:
            t=open_(p.at(b));T=[m for m in range(64,89) if m%12 in t];m=T[min(len(T)-1,tones[k%len(tones)]+(k//len(tones))%2)];p.n(bus,ins,m,b,7,v+p.r.normal(0,.02),late=p.r.normal(0,.06),rel=1.5,pan=p.r.uniform(-.3,.3))
            if ins=='piano' and k%2==0:p.n(bus,ins,next((x for x in range(m-9,m-2) if x%12 in t),m-12),b+1.5,6,v-.05,rel=1.5)
            b+=cyc/2;k+=1
    p.line('vbow',4,'r:4 | D#5:4 | r:4 | r:4 | G#5:4 | r:4 | r:4 | D#5:4 | r:4 | r:4 | C#5:4 | r:4 | r:4 | E5:4 | r:4 | C#5:4 | r:4 | r:4 | F#5:4 | r:4',.35)
    p.strings((12,30),.24,att=3.,rng=((49,61),(56,68),(63,75),(66,78)));p.dyn('str',(12,-26),(16,-8),(21,-3),(26,-7),(30,-22))
    p.line('cello',q[0]+4,'r:2 E3:2 | C#4:4 | B3:4 | r:4 | A3:4 | C#4:3 G#3:1 | F#3:4 | r:4 | G#3:4 | F#3:3 B3:1 | E3:4',.36);p.dyn('vc',(12,-4),(20,-2),(24,-5))
    p.line('piano',p.bars-2,'E3+B3+F#4+G#4:8',.24,ring=8);p.dyn('bell',(0,-1),(32,-3))
    return p
def last_sunlight():
    p=Piece('Last_Sunlight','Last Sunlight',58,4,'E flat major',hall2=6.5)
    i=p.sec('intro','Ebmaj9|Abmaj9/Eb|Ebmaj9|Abmaj9/Eb')
    a=p.sec('A','Ebmaj9|Gm7|Abmaj9|Bb9sus|Cm9|Abmaj9|Fm9|Bb9sus:2 Bb:2')
    b=p.sec('B','Abmaj9|Bb/Ab|Gm7|Cm9|Fm9|Ebadd9/G|Dbmaj9|Bb9sus')
    c=p.sec('C','Ebmaj9|Bbadd9/D|Cm9|Ebadd9/Bb|Abmaj9|Ebadd9/G|Fm9|Bb9sus')
    d=p.sec('D','Cbmaj9|Dbadd9|Ebadd9/G|Abmaj9|Fm9|Ebadd9/G|Abmaj9|Bb9sus')
    o=p.sec('coda','Ebadd9|Abmaj9/Eb|Ebmaj9|Abm6/Eb|Ebadd9|%')
    p.pads((0,p.bars),'warm');p.dyn('pad',(0,-22),(3,-3),(12,-3),(20,0),(28,0),(36,-4),(42,-7))
    p.pads((20,42),'glow',rng=((63,75),(67,79),(74,86),(79,91)),bus='pad2',top=False);p.dyn('pad2',(20,-12),(28,-2),(36,-3),(42,-6))
    p.arp(i,['0 . 2 3 4 . 3 .'],vel=.24,ring=1.3)
    p.arp(a,['0 . 2 3 4 . 3 .','0 . 2 . 4 3 . .'],vel=.25,ring=1.2);p.arp(b,['0 2 3 4 5 . 4 3'],vel=.26,thin=.08);p.arp(c,['0 2 3 5 4 3 5 4','0 2 4 5 6 5 4 3'],vel=.3,thin=.06);p.arp(d,['0 2 3 4 5 4 3 .'],vel=.27,thin=.08);p.arp((36,40),['0 . 2 . 4 . . .'],vel=.2,ring=1.6)
    p.line('piano',a[0],'G4:1.5 Bb4:.5 F5:2 | D5:3 Bb4:1 | C5:1.5 D5:.5 Eb5:1 G4:1 | F4:4 | G4:1.5 C5:.5 D5:1 G5:1 | Eb5:2 C5:2 | Ab4:1.5 Bb4:.5 C5:1 Eb5:1 | C5:2 D5:2',.47,ring=1.4)
    p.line('cello',b[0],'C4:3 Eb4:1 | D4:3 Bb3:1 | F4:2 D4:1 Bb3:1 | Eb4:3 D4:1 | C4:1.5 Ab3:.5 Eb4:2 | G4:2 F4:1 Eb4:1 | F4:3 Ab3:1 | C4:3 Bb3:1',.52);p.dyn('vc',(12,0),(20,-1),(28,-1),(40,-4))
    p.line('piano',b[0]+3,'r:3 G5:1 | r:4 | r:4 | r:2 C6:1 Ab5:1 | F5:4',.3,ring=3)
    p.strings(b,.34,att=1.1);p.strings(c,.44);p.strings(d,.46);p.strings(o,.28,att=1.4);p.dyn('str',(12,-16),(16,-7),(20,-3),(25,0),(30,1),(34,-2),(36,-8),(42,-14))
    p.low((12,20),.32);p.low((20,36),.42);p.low((36,42),.28);p.dyn('low',(12,-10),(20,-2),(30,1),(35,-3),(42,-14))
    p.line('violins',c[0],'G5:1.5 Bb5:.5 F6:2 | D6:3 Bb5:1 | C6:1.5 D6:.5 Eb6:1 G5:1 | F5:3 G5:1 | Eb6:2 C6:1 Bb5:1 | G5:3 Bb5:1 | Ab5:1.5 Bb5:.5 C6:1 Eb5:1 | F5:4',.47,pan=-.3)
    p.line('horn',c[0],'Bb3:4 | F4:4 | Eb4:4 | D4:2 Bb3:2 | C4:4 | Eb4:4 | Ab3:4 | Bb3:4',.36);p.dyn('horn',(20,-6),(28,-2),(36,-6))
    p.line('violins',d[0],'Bb5:3 Gb5:1 | Ab5:3 F5:1 | G5:2 Bb5:2 | C6:3 Bb5:1 | Ab5:2 G5:2 | F5:2 Bb5:2 | Eb5:2 C6:2 | F5:4',.46,pan=-.3);p.line('cello',d[0],'Eb4:3 Db4:1 | F4:3 Eb4:1 | Bb3:4 | Eb4:3 C4:1 | Ab3:2 C4:2 | Bb3:2 G3:2 | C4:3 Eb4:1 | C4:4',.48)
    p.line('piano',o[0],'G4:1.5 Bb4:.5 F5:2 | r:2 C5:1 Eb5:1 | D5:3 G4:1 | F5:3 Eb5:1 | G5:4 | Eb3+Bb3+F4+G4:4',.32,ring=4)
    p.line('solo',o[0]+1,'r:2 G5:2 | F5:3 Bb5:1 | Cb6:3 Ab5:1 | Bb5:4',.32);p.dyn('solo',(36,-3))
    return p
