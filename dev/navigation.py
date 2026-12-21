"""Read the fixed point collision mesh and find paths across its walkable surfaces."""
from collections import defaultdict
from math import ceil,floor,hypot
import heapq
class Nav:
    step=6
    def __init__(self,mesh):
        lines=mesh.decode().splitlines()
        nv,nt=map(int,lines[1].split())
        verts=[None]+[tuple(int(x)/65536 for x in l.split()) for l in lines[2:2+nv]]
        walk=defaultdict(list)
        walls=[]
        d=self.step
        for row in lines[2+nv:2+nv+nt]:
            i,j,k,nx,ny,nz=map(int,row.split())
            tri=[verts[p] for p in (i,j,k)]
            xx,yy,zz=zip(*tri)
            if nz<30000:
                if nz>-30000:walls.append(tri)
                continue
            a,b,c=tri[0]
            for x in range(ceil(min(xx)/d),floor(max(xx)/d)+1):
                for y in range(ceil(min(yy)/d),floor(max(yy)/d)+1):
                    u,v=x*d,y*d
                    s=[(u-p[0])*(q[1]-p[1])-(v-p[1])*(q[0]-p[0]) for p,q in zip(tri,tri[1:]+tri[:1])]
                    if min(s)<=-.001 and max(s)>=.001:continue
                    z=c-((u-a)*nx+(v-b)*ny)/nz
                    if all(abs(z-other)>2 for other in walk[x,y]):walk[x,y].append(round(z,1))
        # Keep the route away from vertical collision surfaces but permit
        # narrow doors. Remaining clearance is a soft cost.
        clearance={}
        for tri in walls:
            xx,yy,zz=zip(*tri)
            a,b=max([(p,q) for p,q in zip(tri,tri[1:]+tri[:1])],key=lambda t:hypot(t[0][0]-t[1][0],t[0][1]-t[1][1]))
            dx=b[0]-a[0];dy=b[1]-a[1]
            for x in range(floor((min(xx)-15)/d),ceil((max(xx)+15)/d)+1):
                for y in range(floor((min(yy)-15)/d),ceil((max(yy)+15)/d)+1):
                    if (x,y) not in walk:continue
                    u,v=x*d-a[0],y*d-a[1];t=min(1,max(0,(dx*u+dy*v)/(dx*dx+dy*dy+.0001)))
                    distance=hypot(u-dx*t,v-dy*t)
                    if distance>=15:continue
                    for z in walk[x,y]:
                        if min(zz)<z+12 and max(zz)>z+4:
                            key=(x,y,z);clearance[key]=min(clearance.get(key,15),distance)
        self.cost={}
        for (x,y),levels in walk.items():
            for z in levels:
                p=(x,y,z);c=clearance.get(p,15)
                if c>2:self.cost[p]=1+(15-c)**2/12
        self.edges={}
        for x,y,z in self.cost:
            self.edges[x,y,z]=[(x+i,y+j,w) for i in (-1,0,1) for j in (-1,0,1) if i or j
                for w in walk.get((x+i,y+j),()) if w-z<8 and z-w<32 and (x+i,y+j,w) in self.cost]
    def near(self,pos,cells=None):
        d=self.step
        def dist(p):
            a=(pos[0]-p[0]*d)**2+(pos[1]-p[1]*d)**2
            if len(pos)>2:a+=max(0,abs(pos[2]-p[2])-8)**2
            return a+8*self.cost[p]
        return min(cells if cells else self.cost,key=dist)
    def trace(self,start,goal):
        p=self.near(start);dest=self.near(goal)
        costs={p:0};parent={p:None};q=[(0,p)]
        while q:
            _,u=heapq.heappop(q)
            if u==dest:break
            for v in self.edges[u]:
                new=costs[u]+self.cost[v]*hypot(u[0]-v[0],u[1]-v[1])
                if v in costs and costs[v]<=new:continue
                parent[v]=u;costs[v]=new
                heapq.heappush(q,(new+hypot(v[0]-dest[0],v[1]-dest[1]),v))
        if dest not in costs:dest=self.near(goal,costs)
        result=[]
        while dest is not None:
            x,y,z=dest;result.append([x*self.step,y*self.step,round(z)])
            dest=parent[dest]
        return result[::-1]
