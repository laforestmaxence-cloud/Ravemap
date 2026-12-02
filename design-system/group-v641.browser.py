from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with TemporaryDirectory() as d:
    code="""import {groupStore} from './group-store-v641.mjs';import {persistentGroupHttp} from './group-http-v641.mjs';const s=groupStore(process.argv[1],{owner:'a',choices:['x','y']});const h=persistentGroupHttp(s,[['Bearer a','a'],['Bearer b','b']]);h.listen(0,'127.0.0.1',()=>console.log(h.address().port));"""
    p=Popen(['node','--input-type=module','-e',code,str(Path(d)/'db')],cwd=root,stdout=PIPE,text=True)
    try:
        url='http://127.0.0.1:'+p.stdout.readline().strip()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
            a=browser.new_context().new_page();b=browser.new_context().new_page()
            for page in [a,b]:
                page.route(url+'/fixture',lambda r:r.fulfill(content_type='text/html',body='<html></html>'));page.goto(url+'/fixture')
            def call(page,actor,path,body=None):
                return page.evaluate('''async ([actor,path,body])=>{const r=await fetch(path,{method:body===null?'GET':'POST',headers:{Authorization:'Bearer '+actor,'Content-Type':'application/json'},...(body===null?{}:{body:JSON.stringify(body)})});return await r.json();}''',[actor,path,body])
            token=call(a,'a','/issue',{'version':0,'recipient':'b'})['token']
            assert call(b,'b','/accept',{'token':token})['ok']
            assert call(a,'a','/vote',{'version':2,'eventId':'x'})['ok']
            assert call(b,'b','/vote',{'version':2,'eventId':'y'})['status']==409
            assert call(b,'b','/vote',{'version':3,'eventId':'y'})['ok']
            x=call(a,'a','/group');y=call(b,'b','/group')
            assert x['tally']==y['tally'] and x['ownVote']=='x' and y['ownVote']=='y' and 'votes' not in x
            assert call(a,'a','/remove',{'version':4,'recipient':'b'})['ok']
            assert call(b,'b','/group')['status']==403
            browser.close()
            print('PASS Chromium two independent contexts, persistent API, revision conflict, aggregate-only other votes, removal')
    finally:
        p.terminate();p.wait(timeout=10)
