#import "Partners.h"
#import <sqlite3.h>
#import <glob.h>
#import <CommonCrypto/CommonDigest.h>
#import <sys/stat.h>
#import <fcntl.h>
#import <unistd.h>

static NSString *str(id s){ return [s isKindOfClass:NSString.class]?s:@""; }
static NSDictionary *obj(id d){ return [d isKindOfClass:NSDictionary.class]?d:@{}; }
static NSArray *arr(id a){ return [a isKindOfClass:NSArray.class]?a:@[]; }
static id json(NSData *d){return d.length?[NSJSONSerialization JSONObjectWithData:d options:0 error:nil]:nil;}
static NSString *hashID(NSString *s){
    NSData *bytes=[s dataUsingEncoding:NSUTF8StringEncoding];
    unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(bytes.bytes,(CC_LONG)bytes.length,digest);
    NSMutableString *value=[NSMutableString string];
    for(int i=0;i<12;i++)[value appendFormat:@"%02x",digest[i]];
    return value;
}
static long long timeAt(id value){
    if([value isKindOfClass:NSNumber.class]){
        long long t=[value longLongValue];return t>100000000000LL?t/1000:t;
    }
    static NSISO8601DateFormatter *basic,*ms;
    if(!basic){
        basic=[NSISO8601DateFormatter new];ms=[NSISO8601DateFormatter new];
        ms.formatOptions=NSISO8601DateFormatWithInternetDateTime|NSISO8601DateFormatWithFractionalSeconds;
    }
    return (long long)([ms dateFromString:str(value)]?:[basic dateFromString:str(value)]).timeIntervalSince1970;
}
static NSNumber *usage(NSDictionary *d,NSArray *fields){
    BOOL found=NO;long long sum=0;
    for(NSString *key in fields){
        id n=d[key];
        if([n isKindOfClass:NSNumber.class] && [n longLongValue]>=0 && [n longLongValue]<10000000000LL){
            found=YES;sum+=[n longLongValue];
        }
    }
    return found?@(sum):nil;
}
static NSDictionary *activity(NSString *tool,long long t){
    NSString *s=tool.lowercaseString;
    int n=3;NSString *name=@"处理任务";
    if([s rangeOfString:@"edit|patch|write|replace|create_file" options:NSRegularExpressionSearch].location!=NSNotFound){n=1;name=@"编辑文件";}
    else if([s rangeOfString:@"read|list|glob|grep|search|fetch|find|view" options:NSRegularExpressionSearch].location!=NSNotFound){n=0;name=@"查阅资料";}
    else if([s rangeOfString:@"bash|shell|exec|terminal|command|test" options:NSRegularExpressionSearch].location!=NSNotFound){n=2;name=@"运行命令";}
    else if([s containsString:@"agent"]||[s isEqual:@"task"])name=@"协调子助手";
    return @{@"at":@(t),@"name":name,@"stop":@(n)};
}
static NSString *hooksDir(NSString *root){return [root stringByAppendingPathComponent:@"Library/Application Support/Niuma/Activity"];}
NSString *HookConfiguration(NSString *source,NSString *executable){
    BOOL cursor=[source isEqual:@"Cursor"];
    if(!cursor&&![source isEqual:@"Trae"])return nil;
    NSArray *events=cursor?@[@"beforeSubmitPrompt",@"preToolUse",@"postToolUse",@"stop",@"subagentStart",@"subagentStop"]:
        @[@"UserPromptSubmit",@"PreToolUse",@"PostToolUse",@"Stop",@"Notification"];
    NSMutableDictionary *hooks=[NSMutableDictionary dictionary];
    for(NSString *event in events){
        NSString *path=[executable stringByReplacingOccurrencesOfString:@"'" withString:@"'\\''"];
        NSString *cmd=[NSString stringWithFormat:@"'%@' --relay %@ %@",path,source,event];
        NSDictionary *action=@{@"type":@"command",@"command":cmd,@"timeout":@3};
        hooks[event]=cursor?@[@{@"command":cmd}]:@[@{@"hooks":@[action]}];
    }
    return [[NSString alloc]initWithData:[NSJSONSerialization dataWithJSONObject:@{@"version":@1,@"hooks":hooks} options:NSJSONWritingPrettyPrinted|NSJSONWritingWithoutEscapingSlashes error:nil] encoding:NSUTF8StringEncoding];
}
// An optional one-way hook. No decisions, commands or context are returned to the agent.
// Write only an opaque ID, an allowlisted action, state, and timestamp.
int relayEvent(NSString *root,NSString *source,NSString *event){
    if(![@[@"Trae",@"Cursor"] containsObject:source])return 0;
    NSDictionary *d=obj(json([NSFileHandle.fileHandleWithStandardInput readDataToEndOfFile]));
    NSString *session=str(d[@"session_id"]?:d[@"conversation_id"]);
    if(!session.length)return 0;
    NSString *e=event.lowercaseString,*state=@"running";
    NSString *agent=str(d[@"agent_id"]?:d[@"subagent_id"]);
    BOOL child=[e hasPrefix:@"subagent"];
    if(child&&!agent.length)return 0;
    if([e isEqual:@"notification"]){
        NSString *kind=str(d[@"notification_type"]);
        if([kind isEqual:@"idle_prompt"])state=@"done";
        else if([@[@"permission_prompt",@"ask_user_question",@"document_review",@"browser_interaction"]containsObject:kind])state=@"waiting";
        else return 0;
    }else if([e isEqual:@"stop"]||[e isEqual:@"subagentstop"]){
        state=[str(d[@"status"])isEqual:@"aborted"]?@"stopped":[str(d[@"status"])isEqual:@"error"]?@"failed":@"done";
    }
    long long t=(long long)NSDate.date.timeIntervalSince1970;
    NSString *folder=hooksDir(root);
    [NSFileManager.defaultManager createDirectoryAtPath:folder withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions:@0700} error:nil];
    NSString *sid=hashID(child?[session stringByAppendingString:agent]:session);
    NSDictionary *data=@{@"source":source,@"id":sid,@"state":state,@"child":@(child),@"at":@(t),
                         @"action":activity(str(d[@"tool_name"]?:d[@"toolName"]),t)};
    NSData *out=[NSJSONSerialization dataWithJSONObject:data options:0 error:nil];
    NSString *path=[folder stringByAppendingPathComponent:[NSString stringWithFormat:@"%@-%lld.jsonl",source,t/86400]];
    int fd=open(path.fileSystemRepresentation,O_WRONLY|O_CREAT|O_APPEND|O_NOFOLLOW,0600);
    if(fd>=0){
        NSMutableData *line=[out mutableCopy];[line appendBytes:"\n" length:1];
        write(fd,line.bytes,line.length);close(fd);
    }
    return 0;
}

@interface Shift : NSObject
@property (strong) NSString *source,*identity,*state,*project;
@property BOOL child;
@property long long start,seen,day;
@property (strong) NSMutableDictionary *usage;
@property (strong) NSMutableArray *events;
@end
@implementation Shift
- (instancetype)init{
 if((self=[super init])){_state=@"recent";_usage=[NSMutableDictionary dictionary];_events=[NSMutableArray array];}
 return self;
}
- (void)event:(NSDictionary *)e{
 if(e && ![_events.lastObject isEqual:e]){[_events addObject:e];if(_events.count>6)[_events removeObjectAtIndex:0];}
}
- (void)accept:(NSDictionary *)d{
 NSString *src=_source,*type=str(d[@"type"]),*tool=nil,*key=str(d[@"id"]);
 long long at=timeAt(d[@"timestamp"]?:d[@"ts"]?:d[@"at"]);
 if(at<_day)return;
 NSNumber *tokens=nil;
 if([src isEqual:@"Claude"]){
    NSDictionary *message=obj(d[@"message"]);
    if([type isEqual:@"assistant"]){
        key=str(message[@"id"]?:d[@"uuid"]);
        tokens=usage(obj(message[@"usage"]),@[@"input_tokens",@"output_tokens",@"cache_read_input_tokens",@"cache_creation_input_tokens"]);
        for(id part in arr(message[@"content"]))if([str(obj(part)[@"type"]) isEqual:@"tool_use"])tool=str(obj(part)[@"name"]);
        NSString *stop=str(message[@"stop_reason"]);
        _state=([stop isEqual:@"end_turn"]||[stop isEqual:@"stop_sequence"])?@"done":@"running";
    }else if([type isEqual:@"user"])_state=@"running";
    else if([str(d[@"subtype"]) isEqual:@"turn_duration"])_state=@"done";
    else return;
    _project=str(d[@"cwd"]).lastPathComponent;
    if(str(d[@"agentId"]).length)_child=YES;
 }else if([src isEqual:@"Gemini"]){
    if([type isEqual:@"gemini"]){
        NSDictionary *call=obj(arr(d[@"toolCalls"]).lastObject);
        tool=str(call[@"name"]);tokens=usage(obj(d[@"tokens"]),@[@"total"]);
        NSString *status=str(call[@"status"]);
        _state=[status isEqual:@"awaiting_approval"]?@"waiting":[status isEqual:@"executing"]?@"running":@"recent";
    }else if([type isEqual:@"user"])_state=@"running";
    else if([type isEqual:@"error"])_state=@"failed";else return;
 }else if([src isEqual:@"Cline"]||[src isEqual:@"Roo Code"]){
    NSString *say=str(d[@"say"]),*ask=str(d[@"ask"]);
    key=[@(at) stringValue];
    if([say isEqual:@"api_req_started"]){
       NSDictionary *data=obj(json([str(d[@"text"]) dataUsingEncoding:NSUTF8StringEncoding]));
       tokens=usage(data,@[@"tokensIn",@"tokensOut",@"cacheWrites",@"cacheReads"]);
       key=[d[@"ts"] description];_state=tokens?@"recent":@"running";
    }else if([ask isEqual:@"completion_result"]||[say isEqual:@"completion_result"])_state=@"done";
    else if([ask isEqual:@"api_req_failed"])_state=@"failed";
    else if([@[@"tool",@"command",@"followup",@"use_mcp_tool"] containsObject:ask])_state=@"waiting";
    else _state=@"recent";
    tool=say.length?say:ask;
 }else if([src isEqual:@"Copilot"]){
    if(!type.length){
       id ext=obj(d[@"agent"])[@"extensionId"];
       if(![str(obj(ext)[@"value"]?:ext).lowercaseString containsString:@"copilot"])return;
       _state=[d[@"isCanceled"]boolValue]?@"stopped":d[@"result"]?@"done":@"recent";
    }else{
       NSDictionary *data=obj(d[@"data"]);
       if([type isEqual:@"assistant.usage"])tokens=usage(data,@[@"inputTokens",@"outputTokens",@"cacheReadTokens",@"cacheWriteTokens"]);
       if([type isEqual:@"session.idle"]||[type isEqual:@"session.shutdown"]||[type isEqual:@"assistant.turn_end"])_state=@"done";
       if([type isEqual:@"assistant.turn_start"]||[type isEqual:@"tool.execution_start"])_state=@"running";
       tool=str(data[@"toolName"]);
    }
 }else{
    if(![src isEqual:d[@"source"]])return;
    _state=str(d[@"state"]);_child=[d[@"child"]boolValue];
    NSDictionary *event=obj(d[@"action"]);
    if([event[@"stop"] isKindOfClass:NSNumber.class]&&[@[@"编辑文件",@"查阅资料",@"协调子助手",@"运行命令",@"处理任务"]containsObject:event[@"name"]])
        [self event:@{@"name":event[@"name"],@"stop":event[@"stop"],@"at":@(at)}];
 }
 if(tokens&&key.length)_usage[key]=@(MAX(tokens.longLongValue,[_usage[key] longLongValue]));
 if(tool.length)[self event:activity(tool,at)];
 if(!_start)_start=at;
 _seen=MAX(_seen,at);
}
- (NSDictionary *)record:(long long)now{
 NSString *tid=[NSString stringWithFormat:@"%@-%@",_source,_identity];
 long long sum=0;
 for(NSNumber *v in _usage.allValues)sum+=v.longLongValue;
 BOOL stale=([_state isEqual:@"running"]||[_state isEqual:@"waiting"]) && now-_seen>600;
 return @{@"id":[@(_day)stringValue],@"thread":tid,@"source":_source,@"project":_project.length?_project:[@"会话 " stringByAppendingString:[tid substringFromIndex:tid.length-5]],
          @"events":_events,@"child":@(_child),@"state":stale?@"quiet":_state,@"start":@(_start),@"seen":@(_seen),@"tokens":_usage.count?@(sum):NSNull.null};
}
@end

@implementation Partners {
 NSString *_root;
 NSMutableDictionary *_cache;
 NSDictionary *_snapshot;
 long long _stamp,_date;
}
- (instancetype)initWithRoot:(NSString *)root{
 if((self=[super init])){_root=[root stringByResolvingSymlinksInPath];_cache=[NSMutableDictionary dictionary];}
 return self;
}
- (NSDictionary *)load:(NSString *)path source:(NSString *)source day:(long long)day{
 NSMutableDictionary *sessions=[NSMutableDictionary dictionary];
 BOOL relay=[source isEqual:@"Cursor"]||[source isEqual:@"Trae"];
 void (^read)(NSDictionary *)=^(NSDictionary *d){
   if(!d.count)return;
   NSString *sid=relay?str(d[@"id"]):path;
   if(!sid.length)return;
   Shift *shift=sessions[sid];
   if(!shift){
     shift=[Shift new];shift.identity=hashID(sid);shift.source=source;shift.day=day;
     shift.child=[path containsString:@"/subagents/"]||[path.lastPathComponent hasPrefix:@"agent-"];
     sessions[sid]=shift;
   }
   [shift accept:d];
 };
 if([path.pathExtension isEqual:@"jsonl"]){
   FILE *f=fopen(path.fileSystemRepresentation,"rb");
   if(!f)return @{};
   char *line=NULL;size_t cap=0;ssize_t n;
   while((n=getline(&line,&cap,f))>0){
     @autoreleasepool{
       if(n>8*1024*1024)continue;
       NSDictionary *d=obj(json([NSData dataWithBytesNoCopy:line length:n freeWhenDone:NO]));
       if([source isEqual:@"Gemini"]&&arr(d[@"messages"]).count){
          for(id m in arr(d[@"messages"]))read(obj(m));
       }else read(d);
     }
   }
   free(line);fclose(f);
 }else{
   id root=json([NSData dataWithContentsOfFile:path options:NSDataReadingMappedIfSafe error:nil]);
   NSArray *messages=arr(obj(root)[@"messages"]?:obj(root)[@"requests"]?:root);
   for(id m in messages)read(obj(m));
 }
 return sessions;
}
- (NSArray *)openCodeAt:(long long)now day:(long long)day{
 NSString *path=[_root stringByAppendingPathComponent:@".local/share/opencode/opencode.db"];
 if(![NSFileManager.defaultManager fileExistsAtPath:path])return @[];
 sqlite3 *db=NULL;
 if(sqlite3_open_v2(path.fileSystemRepresentation,&db,SQLITE_OPEN_READONLY,NULL)!=SQLITE_OK){sqlite3_close(db);return @[];}
 const char *sql="SELECT m.session_id,m.id,m.time_created,s.parent_id,json_extract(m.data,'$.tokens'),json_extract(m.data,'$.time.completed'),json_extract(m.data,'$.error.name') FROM message m JOIN session s ON m.session_id=s.id WHERE m.time_created>=? AND json_extract(m.data,'$.role')='assistant' ORDER BY m.time_created";
 sqlite3_stmt *q=NULL;
 NSMutableDictionary *byID=[NSMutableDictionary dictionary];
 if(sqlite3_prepare_v2(db,sql,-1,&q,NULL)==SQLITE_OK){
    sqlite3_bind_int64(q,1,day*1000);
    while(sqlite3_step(q)==SQLITE_ROW){
        NSString *sid=@((const char *)sqlite3_column_text(q,0));
        Shift *shift=byID[sid];if(!shift){
          shift=[Shift new];shift.source=@"OpenCode";shift.day=day;shift.identity=hashID(sid);
          shift.child=sqlite3_column_type(q,3)!=SQLITE_NULL;
          shift.start=sqlite3_column_int64(q,2)/1000;byID[sid]=shift;
        }
        shift.seen=sqlite3_column_int64(q,2)/1000;
        shift.state=sqlite3_column_type(q,6)!=SQLITE_NULL?@"failed":sqlite3_column_type(q,5)!=SQLITE_NULL?@"recent":@"running";
        const char *value=(const char *)sqlite3_column_text(q,4);
        if(value){
            NSDictionary *u=obj(json([NSData dataWithBytes:value length:strlen(value)]));
            NSNumber *tokens=usage(u,@[@"total"]);
            if(!tokens){
                NSNumber *count=usage(u,@[@"input",@"output",@"reasoning"]);
                if(count)tokens=@(count.longLongValue+usage(obj(u[@"cache"]),@[@"read",@"write"]).longLongValue);
            }
            if(tokens)shift.usage[@((const char *)sqlite3_column_text(q,1))]=tokens;
        }
    }
 }
 sqlite3_finalize(q);sqlite3_close(db);
 NSMutableArray *records=[NSMutableArray array];
 for(Shift *shift in byID.allValues)[records addObject:[shift record:now]];
 return records;
}
- (NSDictionary *)snapshotAt:(long long)now day:(long long)day{
 if(_date==day && _snapshot && now>=_stamp && now-_stamp<5)return _snapshot;
 if(_date!=day)[_cache removeAllObjects];
 _date=day;_stamp=now;
 NSDictionary *patterns=@{
   @"Claude":@[@".claude/projects/*/*.jsonl",@".claude/projects/*/*/subagents/agent-*.jsonl"],
   @"Gemini":@[@".gemini/tmp/*/chats/session-*.json*"],
   @"Trae":@[@"Library/Application Support/Niuma/Activity/Trae-*.jsonl"],
   @"Cursor":@[@"Library/Application Support/Niuma/Activity/Cursor-*.jsonl"],
   @"Copilot":@[@".copilot/session-state/*/events.jsonl",@"Library/Application Support/Code/User/workspaceStorage/*/chatSessions/*.json"],
   @"Cline":@[@"Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/tasks/*/ui_messages.json"],
   @"Roo Code":@[@"Library/Application Support/Code/User/globalStorage/rooveterinaryinc.roo-cline/tasks/*/ui_messages.json"]};
 NSMutableSet *available=[NSMutableSet set],*seen=[NSMutableSet set];
 NSMutableArray *items=[NSMutableArray array];
 int missing=0;
 for(NSString *src in patterns)for(NSString *pattern in patterns[src]){
   glob_t result={0};
   if(!glob([_root stringByAppendingPathComponent:pattern].fileSystemRepresentation,GLOB_NOSORT,NULL,&result)){
     for(size_t i=0;i<result.gl_pathc;i++)@autoreleasepool{
       NSString *path=[NSFileManager.defaultManager stringWithFileSystemRepresentation:result.gl_pathv[i] length:strlen(result.gl_pathv[i])];
       if(![@[@"json",@"jsonl"]containsObject:path.pathExtension])continue;
       struct stat st;
       if(lstat(path.fileSystemRepresentation,&st)||!S_ISREG(st.st_mode))continue;
       [available addObject:src];
       if(st.st_mtime<day)continue;
       if(st.st_size>128*1024*1024 || ![path.stringByResolvingSymlinksInPath hasPrefix:[_root stringByAppendingString:@"/"]]){missing++;continue;}
       [seen addObject:path];
       NSArray *stamp=@[@(st.st_mtime),@(st.st_mtimespec.tv_nsec),@(st.st_size)];
       if(![_cache[path][@"stamp"] isEqual:stamp]){
          NSDictionary *sessions=[self load:path source:src day:day];
          _cache[path]=@{@"stamp":stamp,@"sessions":sessions};
       }
       for(Shift *s in [_cache[path][@"sessions"] allValues])if(s.seen)[items addObject:[s record:now]];
     }
   }
   globfree(&result);
 }
 for(NSString *path in _cache.allKeys)if(![seen containsObject:path])[_cache removeObjectForKey:path];
 if([NSFileManager.defaultManager fileExistsAtPath:[_root stringByAppendingPathComponent:@".local/share/opencode/opencode.db"]])
   [available addObject:@"OpenCode"];
 [items addObjectsFromArray:[self openCodeAt:now day:day]];
 _snapshot=@{@"turns":items,@"available":[available.allObjects sortedArrayUsingSelector:@selector(compare:)],@"missing":@(missing)};
 return _snapshot;
}
@end
