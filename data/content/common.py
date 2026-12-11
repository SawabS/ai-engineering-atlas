ALL=[]
def C(cat,name,level,summary,body,sources,related):
    ALL.append(dict(cat=cat,name=name,level=level,summary=summary,body=body,sources=[{"t":t,"u":u} for t,u in sources],related=related))
