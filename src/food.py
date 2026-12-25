import json,sys,os
D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'foods.json')))
q=' '.join(sys.argv[1:]).lower().split()
r=sorted((k for k in D if all(w in k.lower() for w in q)),key=len)[:12]
for k in r: print(k,D[k])
print(len(r),'shown; per 100 g')
