"""All records below are local synthetic fixtures. No user state is modified."""
import datetime as dt
import json
import pathlib
import sqlite3
import subprocess
import sys
import tempfile
import time

binary = sys.argv[1]
stamp = int(time.time())
iso = dt.datetime.fromtimestamp(stamp,dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
def write(name,rows):
    path = home/name
    path.parent.mkdir(parents=True,exist_ok=True)
    if name.endswith(".jsonl"):
        path.write_text(''.join(json.dumps(line,separators=(',',':'))+'\n' for line in rows))
    else:
        path.write_text(json.dumps(rows))
    return str(path)

def hook(source,event,sid='xyz',**extra):
    data=dict(session_id=sid,hook_event_name=event,prompt='MUST-NOT-LEAK',**extra)
    out=subprocess.check_output([binary,str(home),source,event],input=json.dumps(data).encode())
    assert not out

def scan():
    raw=subprocess.check_output([binary,str(home)])
    assert b'MUST-NOT-LEAK' not in raw
    snapshot=json.loads(raw)
    assert 'PostToolUse' in json.loads(snapshot['config']['Trae'])['hooks']
    assert 'subagentStop' in json.loads(snapshot['config']['Cursor'])['hooks']
    return {i.get('source','Codex')+(' child' if i['child'] else ''):i for i in snapshot['turns']}

with tempfile.TemporaryDirectory() as tmp:
    home=pathlib.Path(tmp).resolve()
    home.joinpath('.codex').mkdir()
    db=sqlite3.connect(home/'.codex/state_5.sqlite')
    history=sqlite3.connect(home/'.codex/thread_history_1.sqlite')
    db.executescript("""CREATE TABLE threads(id,rollout_path,cwd,agent_nickname,agent_role,source,archived);
    CREATE TABLE thread_spawn_edges(child_thread_id,parent_thread_id);
    INSERT INTO thread_spawn_edges VALUES ('kid','boss');""")
    history.execute('CREATE TABLE thread_turns(thread_id,turn_id,root_turn_id,status,started_at,completed_at,rollout_byte_offset,rollout_end_byte_offset)')
    for tid in ('boss','kid'):
        evt=[dict(type='token_usage_record',timestamp=iso,payload={'turn_id':tid,'turn_token_usage':{'total_tokens':51000}})]*2
        evt.append(dict(type='event_msg',timestamp=iso,payload={'turn_id':tid,'type':'item_completed','item':{'type':'CommandExecution','command':['ls'],'aggregated_output':'MUST-NOT-LEAK'}}))
        if tid=='boss':
            evt.append(dict(type='event_msg',timestamp=iso,payload={'turn_id':tid,'type':'exec_approval_request'}))
        path=write('.codex/sessions/'+tid+'.jsonl',evt)
        with open(path,'a') as f:f.write('{"type":"unfinished"')
        db.execute("insert into threads values(?,?,'/tmp/demo',null,null,'cli',0)",(tid,path))
        history.execute("insert into thread_turns values(?,?,'boss','inProgress',?,null,0,null)",(tid,tid,stamp))
    db.commit();history.commit()
    msg={'type':'assistant','timestamp':iso,'message':{'id':'a','content':[{'type':'tool_use','name':'Edit','input':'MUST-NOT-LEAK'}],'usage':{'output_tokens':5,'input_tokens':9,'cache_read_input_tokens':7},'stop_reason':'end_turn'}}
    write('.claude/projects/x/abc.jsonl',[msg,msg])
    write('.claude/projects/x/abc/subagents/agent-a.jsonl',[msg])
    gem={'type':'gemini','timestamp':iso,'id':'g','tokens':{'total':415},'content':'MUST-NOT-LEAK'}
    write('.gemini/tmp/abc/chats/session-b.jsonl',[{'sessionId':'x'},gem,gem])
    base='Library/Application Support/Code/User/'
    for folder in ['saoudrizwan.claude-dev','rooveterinaryinc.roo-cline']:
        write(base+'globalStorage/'+folder+'/tasks/task1/ui_messages.json',[{'ts':stamp*1000,'say':'api_req_started','text':json.dumps({'request':'MUST-NOT-LEAK','tokensIn':6,'tokensOut':3,'cacheReads':3})},{'ts':stamp*1000,'ask':'completion_result'}])
    write('.copilot/session-state/2/events.jsonl',[{'timestamp':iso,'id':'k','type':'assistant.usage','data':{'inputTokens':11,'outputTokens':8}}])
    home.joinpath('.local/share/opencode').mkdir(parents=True)
    oc=sqlite3.connect(home/'.local/share/opencode/opencode.db')
    oc.executescript("CREATE TABLE session(id,parent_id);INSERT INTO session VALUES ('a',null);CREATE TABLE message(id,session_id,time_created,data);")
    oc.execute("INSERT INTO message VALUES('m','a',?,?)",(stamp*1000,json.dumps(dict(role='assistant',tokens=dict(input=7,output=2,cache={'read':1})))))
    oc.commit()
    hook('Trae','PreToolUse',tool_name='Edit')
    hook('Trae','Notification',notification_type='permission_prompt')
    hook('Cursor','preToolUse',tool_name='Read')
    hook('Cursor','subagentStart',agent_id='zz')
    first=scan()
    for src,n in [('Codex',51000),('Codex child',51000),('Claude',21),('Claude child',21),('Gemini',415),('Copilot',19),('Cline',12),('Roo Code',12),('Trae',None),('Cursor',None),('Cursor child',None),('OpenCode',10)]:
        assert first[src]['tokens']==n,(src,first[src]['tokens'])
    assert first['Codex']['state']==first['Trae']['state']=='waiting'
    assert first['Codex child']['state']==first['Cursor']['state']=='running'
    assert first['Claude']['events'][0]['stop']==1
    hook('Trae','Stop')
    assert scan()['Trae']['state']=='done'
    assert not any('MUST-NOT-LEAK' in f.read_text() for f in (home/'Library/Application Support/Niuma/Activity').glob('*.jsonl'))
    print('PASS · 9 adapters, subagents, hooks, waiting, duplicate records, command privacy, incomplete lines')
