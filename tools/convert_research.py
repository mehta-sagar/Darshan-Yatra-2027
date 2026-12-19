import json, re, math
R='/mnt/project-files/darshan-yatra-2027/research/'
J=lambda f: json.load(open(R+f))
temples=J('temples.json'); hotels=J('hotels.json'); photos=J('photo_spots.json'); plan=J('plan.json'); road=J('road.json'); route=J('route.json'); srcs=J('sources.json')
def src(k):
    if isinstance(k,list): return [src(x) for x in k]
    return srcs.get(k, k) if isinstance(k,str) else k
def walk(x):
    # replace "src" keys with URLs
    if isinstance(x,dict): return {k:(src(v) if k.endswith('src') else walk(v)) for k,v in x.items()}
    if isinstance(x,list): return [walk(v) for v in x]
    return x
# days
PL={'salasar':['Salasar'],'khatu':['Khatu'],'sanwariya':['Mandphiya','Sanwariya'],'shreenathji':['Nathdwara','Mangla','Shringar','Rajbhog','jhanki'],'dakor':['Dakor','Ranchhodraiji'],'home':['Home, Adajan']}
dates={1:'2027-01-14',2:'2027-01-15',3:'2027-01-16',4:'2027-01-17',5:'2027-01-18'}
dayplace={1:['salasar'],2:['salasar','khatu','sanwariya'],3:['sanwariya','shreenathji'],4:['shreenathji','dakor'],5:['dakor','home']}
days=[]
for d in plan['days']:
    items=[]; seen=set()
    for it in d['plan']:
        w=it['what']; o={'t':it['time'],'en':w}
        lw=w.lower()
        if re.search(r'darshan|aarti|mangla|jhanki|shringar|rajbhog',lw): o['type']='darshan'
        if w.startswith('Reach') and 'darshan' not in lw[:40]: o.pop('type',None)
        elif re.search(r'photo|statue|fort|sunset',lw): o['type']='sight'
        elif re.search(r'full tank|fuel at|petrol',lw) and not re.search(r'lunch|break',lw): o['type']='fuel'
        elif re.search(r'break|tea|lunch|dinner|breakfast',lw): o['type']='food'
        if re.search(r'ghat|fog|hilly|caution|no overtaking',lw) and 'type' not in o: o['type']='warn'
        # place: arrival or darshan at a temple of this day
        for pid in (dayplace[d['day']][::-1] if w.startswith('Reach') else dayplace[d['day']]):
            if pid=='home' and not w.startswith('Home'): continue
            if any(k.lower() in lw for k in PL[pid]) and (o.get('type')=='darshan' or w.startswith('Reach') or w.startswith('Home') or pid in seen):
                if re.search(r'leave|pass nathdwara|bypass',lw) and o.get('type')!='darshan': continue
                o['place']=pid; seen.add(pid); break
        if d['day']==4 and o.get('type')=='darshan' and 'place' not in o: o['place']='shreenathji'
        if d['day']==3 and w.startswith('Reach Nathdwara'): o['place']='shreenathji'
        if it.get('lat'): o['lat']=it['lat']; o['lng']=it['lng']; o['pin']=it.get('place','')
        items.append(o)
    days.append({'date':dates[d['day']],'title':{'en':d['title']},'km':d['km'],'night':d['night'],'items':items})
# hotels
cnt={}; H=[]
for i,h in enumerate(hotels):
    cnt[h['night']]=cnt.get(h['night'],0)+1
    H.append({'id':f"h{i}",'night':h['night'],'temple':h['temple'],'n':cnt[h['night']],'name':h['name'],'lat':h['lat'],'lng':h['lng'],
      'dist':f"{h['straight_line_km_to_temple']} km to temple (straight line)",'price':h['price'],'phone':h.get('phone',''),
      'parking':'Ask on call','family':'Ask on call','rating':'Google '+h.get('google','-'),'note':h.get('note',''),'check':h.get('must_have_check',''),
      'src':h.get('booking_link') or (src(h['src'][0]) if h.get('src') else '')})
# stops
S=[]
for i,s in enumerate(route['stops']):
    S.append({'id':f"r{i}",'type':s['type'],'lat':s['lat'],'lng':s['lng'],'leg':s['leg'],'km':s.get('km_from_leg_start'),
      'name':{'en':s['name']},'note':{'en':' · '.join(x for x in [('Google '+s['google']) if s.get('google') else '', s.get('veg',''), s.get('note','')] if x)},
      'phone':s.get('phone',''),'washroom':s.get('washroom','')})
tolls=[walk(t) for t in route['tolls']]
P=[]
for i,p in enumerate(photos):
    m=re.search(r'Day (\d)',p['day']); dd=dates.get(int(m.group(1))) if m else None
    P.append({'n':i+1,'id':f"ph{i}",'lat':p['lat'],'lng':p['lng'],'wiki':None,'day':dd,'when':p['day'],
      'name':{'en':p['name']},'adds':p.get('time_needed',''),'light':{'en':p.get('best_light','')},
      'note':{'en':' · '.join(x for x in [p.get('note',''), 'Fee: '+p['fee'] if p.get('fee') else '', 'Google '+p['google'] if p.get('google') else ''] if x)},'src':src(p.get('src'))})
legs=[walk(l) for l in route['legs']]
out={'days':days,'hotels':H,'stops':S,'tolls':tolls,'photos':P,'legs':legs,'temples':{t['id']:walk(t) for t in temples},'road':walk(road),'costs':walk(plan['costs']),'tollTotals':route.get('toll_totals_known_car_single'),'tollNote':route.get('toll_note'),'meta':walk(plan['meta'])}
open('/home/user/temple-yatra/js/research.js','w').write('// Generated from the research thread data (19 Dec 2026). Do not edit by hand; re-run the converter.\nwindow.RESEARCH = '+json.dumps(out,ensure_ascii=False,indent=0)+';\n')
for d in days: print(d['date'],[ (i['t'],i.get('place'),i.get('type')) for i in d['items'] if i.get('place')])
print(len(H),len(S),len(tolls),len(P))
