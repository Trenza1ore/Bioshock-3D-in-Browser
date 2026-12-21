"""Translate the prototype's named props, routes and exits to phone controls."""
from navigation import Nav
from math import dist
import re

# A route is a list of (goal ID, short label, target, interaction). Named
# targets use the original level coordinates. Integers are trigger IDs.
# 'return' variants run after the B map. A direct Dev entry starts fresh.
routes={
'5A':[
 (1,'Reach the bathysphere',5,''),
 (2,'Find Sander Cohen',(-61,45,30),''),
 (4,'Photograph Fitzpatrick','Prop_piano_1','Take photo'),
 (5,'Visit the masterpiece','Prop_Master_piece_1','Post photo'),
 (6,'Enter Poseidon Plaza',1,'5B')],
'5B':[
 (10,'Find Hector Rodriguez',(-242,-64,-12),'Take photo'),
 (12,'Find Silas Cobb',(133,200,-10),'Take photo'),
 (14,'Return to the atrium',1,'5A')],
'5A return':[
 (14,'Finish the masterpiece','Prop_cohen_masterpiece_1','Post photos'),
 (19,'Leave for Hephaestus',56,'6A')],
'6A':[
 (20,'Check the mag-locks','Prop_lever_1','Inspect'),
 (21,'Search the body','Prop_corpse_babyjane_1','Search'),
 (22,'Enter Heat Loss Monitoring',14,'6B')],
'6B':[
 (22,'Find the diary','Prop_audio_diary_1','Read diary'),
 (24,'Reach the workshops',(-130,-300,-20),''),
 (25,'Unlock Kyburz’s office','Lock_1','Enter code'),
 (26,'Pick up the EMP','Prop_EMP_bomb_1','Take EMP'),
 (27,'Overload the core','Prop_EMP_bomb_place_1','Place EMP'),
 (30,'Return to the mag-locks',1,'6A')],
'6A return':[
 (30,'Disable the mag-locks','Prop_lever_1','Pull lever'),
 (35,'Enter Central Control',15,'7')],
'7':[
 (32,'Reach the air duct',(-104,-196,0),''),
 (32,'Crouch through the duct',(65,-207,-20),''),
 (32,'Find Andrew Ryan',8,''),
 (32,'Confront Ryan',(365,-136,-2),'Confront Ryan'),
 (33,'Override self-destruct','Prop_lever_1','Use override'),
 (33,'Escape to the safehouse',19,'8A')],
'8A':[(38,'Enter Mercury Suites',8,'8B')],
'8B':[
 (38,'Find Suchong’s diary','Prop_audio_diary_1','Read diary'),
 (40,'Find the first dose',6,'Take Lot 192'),
 (41,'Find the Paparazzi diary','Prop_audio_diary_2','Read diary'),
 (41,'Unlock the penthouse lift','Lock_1','Enter code'),
 (41,'Collect the remedy','Prop_Lot192_A_1','Take Lot 192'),
 (43,'Leave Mercury Suites',1,'8A')],
'8A return':[(43,'Go to Point Prometheus',9,'9')],
'9':[
 (45,'Search the Big Daddy','Prop_corpse_bigdaddy_bouncer_1','Search'),
 (47,'Find the pheromone sample',(-260,153,35),'Take sample'),
 (49,'Collect the bodysuit',(-125,326,28),'Take suit'),
 (51,'Change your voice',(-104,-47,42),'Modify voice'),
 (53,'Enter the Proving Grounds',1,'10')],
# No objective records or exits were shipped for either of the last maps.
# Follow the door chain to the lift, then the steps up to the injector.
'10':[(0,'Cross the atrium',(-400,-96,-14),''),(0,'Ride the lift to Fontaine',(223,341,-13),'11')],
'11':[(0,'Approach the injector',(0,-20,3),'Endings')]
}

def xyz(s):
    return [round(int(v)/65536) for v in s.split()]

def stages(index,mesh,raw,goals):
    blocks=raw.decode('latin1').replace('\r','').split('#\n}\n')
    count=int(blocks[1].splitlines()[0])
    first=count+1
    actors,diaries,locks,doors={},{},{},{}
    for b in blocks[first:first+int(blocks[first].splitlines()[0])]:
        a=b[b.index('{')+2:].splitlines()
        if a[0]=='box_zTRIGGER':
            actors[int(a[1].split('_')[-1])]=xyz(a[5+int(a[4])])
        if a[0]=='props':
            actors[a[2]]=xyz(a[4])
            if a[2].startswith('Prop_audio_diary_'):diaries[a[2]]=int(a[7])-101
        if a[0]=='Lock':locks[a[1]]=a[3]
        if a[0]=='door':doors[a[2]]=a[5]
    for key,door in locks.items():
        actors[key]=xyz(doors[door])
    nav=Nav(mesh)
    name=['5A','5B','6A','6B','7','8A','8B','9','10','11'][index]
    result={}
    for i in range(count):
        key=name+(' return' if i else '')
        start=xyz(blocks[i+1].split('{\n')[1].splitlines()[0])
        steps=[]
        for goal,title,target,action in routes[key]:
            point=target if isinstance(target,tuple) else actors[target]
            path=nav.trace(start,point)
            gap=dist(path[-1][:2],point[:2])
            if gap>39:raise ValueError((key,title,point,path[-1],gap))
            # A compact series of guide arrows, using actual floor heights.
            track=path[::3]
            if track[-1]!=path[-1]:track.append(path[-1])
            steps.append(dict(title=title,action=action,track=track,detail=goals.get(goal,'')))
            if action=='Read diary':steps[-1]['diary']=diaries[target]
            if action=='Enter code':
                x,y,z=map(int,doors[locks[target]].split())
                steps[-1]['lock']=[x,z,-y]
                steps[-1]['diary']=next(t['diary'] for t in reversed(steps) if 'diary' in t)
            start=path[-1]
        result['back' if i else 'out']=steps
    return result

def goal_text(files):
    goals={}
    for b in re.split(r'\nG(?=\d+\n)',files['goals_help_page.txt'].decode('cp1252').replace('\r',''))[1:]:
        lines=b.splitlines()
        # After the shared chapter summary, each numbered subgoal adds
        # its own title and more specific instructions.
        for j in range(3,len(lines)-2,3):
            if not lines[j].isdigit():break
            detail=lines[j+2].strip().replace('\\n',' ')
            if detail and detail!='WASTE':goals[int(lines[0])]=detail
    return goals

def cutscenes(files,root):
    # The surviving scripts specify each image rectangle and the caption
    # line breaks. Reflow the dialogue independently for phone screens.
    result=[]
    for i in (1,2):
        lines=files[f'cutscene{i}_8800.txt'].decode('cp1252').splitlines()
        names=lines[1:4]
        for n in names:(root/n).write_bytes(files[n])
        frames=[]
        for block in '\n'.join(lines).split('\n#\n')[1:]:
            image=re.search(r'imageId (\d+) 0 (\d+) (\d+) (\d+)',block)
            if not image:continue
            index,y,w,h=map(int,image.groups())
            text=' '.join(line.strip() for line in re.findall(r'pos [^\n]*startFrame[^\n]*\n([^\n]*)',block) if line.strip())
            if not w and len(text)<30:continue
            frames.append(dict(name=names[index] if w else '',bottom=y==128,text=text,
                ms=max(2400,1250+len(text.split())*325)))
        result.append(frames)
    return result
