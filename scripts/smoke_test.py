"""Test d'intégration à lancer APRÈS docker compose up. Crée puis supprime les données de test."""
import getpass, http.cookiejar, json, os, uuid, urllib.request, urllib.error, io, zipfile
base=os.environ.get("TEST_ORIGIN","http://localhost:3000").rstrip("/")
password=os.environ.get("TEST_ADMIN_PASSWORD") or getpass.getpass("Mot de passe admin : ")
opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def request(path,method="GET",body=None,content_type="application/json",expected=200,raw=False):
    data=None if body is None else (body if isinstance(body,bytes) else json.dumps(body).encode())
    headers={"Origin":base}
    if data is not None: headers["Content-Type"]=content_type
    req=urllib.request.Request(base+"/api/"+path,data=data,headers=headers,method=method)
    try: resp=opener.open(req,timeout=20)
    except urllib.error.HTTPError as error: resp=error
    status=resp.status; result=resp.read()
    assert status==expected,(path,status,result[:200])
    return result if raw else json.loads(result)
slug="smoke-"+uuid.uuid4().hex[:12]; resource=None; message_id=None; project=False; logged=False
try:
    assert request("health")["status"]=="ok"
    assert "profile" in request("portfolio")
    request("admin/projects",expected=401)
    request("admin/login","POST",{"password":password});logged=True
    request("admin/session")
    request("admin/projects","POST",{"slug":slug,"title":"Test temporaire","category":"Test","summary":"Test de persistance","body":"Test automatique temporaire.","tags":["Test"],"status":"Test","visual":"app","featured":False,"link":None},expected=201);project=True
    assert any(p["slug"]==slug for p in request("portfolio")["projects"])
    request("contact","POST",{"name":"Smoke test","email":"test@example.com","subject":slug,"message":"Message de vérification automatique.","website":""},expected=201)
    message_id=next(m["id"] for m in request("admin/messages") if m["subject"]==slug)
    request("admin/messages/"+str(message_id),"PATCH",{"read":True})
    blob=io.BytesIO()
    with zipfile.ZipFile(blob,"w") as archive: archive.writestr("verification.txt","OK")
    boundary="----"+uuid.uuid4().hex
    parts=[]
    for key,value in {"title":"Archive test","kind":"project","description":"Test temporaire","project_slug":slug}.items():
        parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{key}\"\r\n\r\n{value}\r\n".encode())
    parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"test.zip\"\r\nContent-Type: application/zip\r\n\r\n".encode()+blob.getvalue()+b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    resource=request("admin/resources","POST",b"".join(parts),"multipart/form-data; boundary="+boundary,201)["id"]
    assert request("resources/"+resource+"/download",raw=True)==blob.getvalue()
    assert next(r for r in request("admin/resources") if r["id"]==resource)["downloads"]>=1
    print("OK : santé, authentification, projet, contact, message, upload et téléchargement.")
finally:
    if logged:
        for path in ([f"admin/resources/{resource}"] if resource else [])+([f"admin/messages/{message_id}"] if message_id else [])+([f"admin/projects/{slug}"] if project else []):
            try: request(path,"DELETE")
            except Exception as error: print("Nettoyage manuel nécessaire :",path,error)
        request("admin/logout","POST")
