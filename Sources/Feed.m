#import "Feed.h"
#import <sqlite3.h>

static NSString *string(id value) {
    return [value isKindOfClass:NSString.class] ? value : @"";
}
static NSDictionary *dict(id value) {
    return [value isKindOfClass:NSDictionary.class] ? value : @{};
}
static NSArray *array(id value) {
    return [value isKindOfClass:NSArray.class] ? value : @[];
}
static NSString *cut(NSString *value, NSInteger length) {
    if (value.length <= length) return value;
    return [[value substringWithRange:[value rangeOfComposedCharacterSequencesForRange:NSMakeRange(0, length)]]
            stringByAppendingString:@"…"];
}
static BOOL matches(NSString *s, NSString *pattern) {
    return [s rangeOfString:pattern options:NSRegularExpressionSearch|NSCaseInsensitiveSearch].location != NSNotFound;
}
static NSString *fileLabel(NSString *path) {
    NSString *f = string(path).lastPathComponent;
    if (!f.length || f.length > 95 || [f hasPrefix:@"."] ||
        matches(f, @"(secret|credential|password|token[_.-]?key|\\.(pem|key)$|[\\n\\r])")) return @"";
    return cut(f, 36);
}
static NSString *column(sqlite3_stmt *st, int i) {
    const unsigned char *s = sqlite3_column_text(st, i);
    return s ? [NSString stringWithUTF8String:(const char *)s] ?: @"" : @"";
}
static BOOL query(NSString *path, NSString *sql, void (^consume)(sqlite3_stmt *)) {
    sqlite3 *db = NULL;
    sqlite3_stmt *st = NULL;
    BOOL ok = sqlite3_open_v2(path.fileSystemRepresentation, &db, SQLITE_OPEN_READONLY, NULL) == SQLITE_OK;
    if (ok) {
        sqlite3_busy_timeout(db, 250);
        ok = sqlite3_prepare_v2(db, sql.UTF8String, -1, &st, NULL) == SQLITE_OK;
    }
    if (ok) {
        int result;
        while ((result = sqlite3_step(st)) == SQLITE_ROW) consume(st);
        ok = result == SQLITE_DONE;
    }
    sqlite3_finalize(st);
    sqlite3_close(db);
    return ok;
}

static void mark(NSMutableDictionary *t, int stop, NSString *name, NSString *file, long long at) {
    NSMutableArray *events = t[@"events"];
    NSDictionary *e = @{@"stop":@(stop), @"name":name, @"file":file ?: @"", @"at":@(at)};
    if ([events.lastObject isEqual:e]) return;
    [events addObject:e];
    if (events.count > 8) [events removeObjectAtIndex:0];
}

static void commandEvent(NSMutableDictionary *t, NSDictionary *item, long long at) {
    // Use structured hints first. Only inspect the command locally, never its output.
    NSArray *parsed = array(item[@"parsed_cmd"] ?: item[@"commandActions"]);
    NSString *op = string(dict(parsed.firstObject)[@"type"]);
    NSString *file = fileLabel(dict(parsed.firstObject)[@"path"] ?: dict(parsed.firstObject)[@"name"]);
    id cmd = item[@"command"] ?: item[@"cmd"];
    NSString *s = cut(string([cmd isKindOfClass:NSArray.class] ? [cmd lastObject] : cmd), 800);
    s = [s componentsSeparatedByString:@"\n"].firstObject;
    NSString *label = @"执行命令";
    int station = 2;
    if (matches(s, @"(^|[ /;&|])(pytest|jest|vitest|playwright|xctest|unittest|mocha|ctest|rspec|test\\w*\\.(js|ts|py)|((npm run|npm|yarn|pnpm|go|cargo|swift|bun|make|python3? -m) test)|[^ ]*[-._/]test[s]?.(js|cjs|ts|py))([ .;|&]|$)")) {
        label = @"运行测试";
    } else if (matches(s, @"(^|[ /;&|])(clang|swiftc|tsc|make|cmake|xcodebuild|gradle|build\\.sh|((npm run|pnpm|yarn|go|swift|cargo|bun) build))([ ;|&]|$)")) {
        label = @"构建项目";
    } else if ([op isEqual:@"search"] || matches(s, @"(^|[ /;&|])(rg|grep|find|git (diff|log|status))([ ;|&]|$)")) {
        station = 0; label = @"检索项目";
    } else if (matches(s, @"(^|[ /;&|])(apply_patch|tee|mkdir|mv|cp|touch|sed -i)( |$)|[[:space:]]>{1,2} ?[^& /]")) {
        station = 1; label = @"更新文件";
    } else if ([op isEqual:@"read"] || [op hasPrefix:@"list"] ||
               matches(s, @"(^|[ /;&|])(cat|head|tail|ls|pwd|sed|wc|du|stat)([ ;|&]|$)")) {
        station = 0; label = @"查看文件";
    }
    if ([string(item[@"status"]) isEqual:@"failed"]) label = [label stringByAppendingString:@" · 未成功"];
    mark(t, station, label, file, at);
}

static void consumeItem(NSMutableDictionary *t, NSDictionary *item, long long at) {
    NSString *kind = [string(item[@"type"]) lowercaseString];
    if ([kind isEqual:@"commandexecution"]) {
        commandEvent(t, item, at);
    } else if ([kind isEqual:@"filechange"]) {
        id changes = item[@"changes"];
        NSString *path = [changes isKindOfClass:NSDictionary.class] ? [changes allKeys].firstObject :
                          dict(array(changes).firstObject)[@"path"];
        mark(t, 1, @"编辑文件", fileLabel(path), at);
    } else if ([kind isEqual:@"websearch"] || [string(item[@"kind"]) hasPrefix:@"web."]) {
        mark(t, 0, @"查阅网络资料", nil, at);
    } else if ([kind isEqual:@"imageview"]) {
        mark(t, 0, @"查看图像", fileLabel(item[@"path"]), at);
    } else if ([kind containsString:@"collab"]) {
        mark(t, 3, @"协调子助手", nil, at);
    } else if ([kind isEqual:@"mcptoolcall"] || [kind isEqual:@"dynamictoolcall"]) {
        mark(t, 2, @"调用工具", nil, at);
    } else if ([kind isEqual:@"plan"]) {
        mark(t, 0, @"整理计划", nil, at);
    } else if ([kind isEqual:@"agentmessage"] && [string(item[@"phase"]) isEqual:@"commentary"]) {
        // Only the latest public progress update, in memory. Never user's first message or reasoning.
        NSString *note = string(dict(array(item[@"content"]).firstObject)[@"text"]);
        if (note.length) t[@"note"] = cut(note, 155);
    }
}

@interface TurnReader : NSObject
@property (strong) NSMutableDictionary *data;
@property (copy) NSString *path;
@property unsigned long long offset, start;
@property BOOL exact, waiting;
@property (strong) NSMutableSet *pending;
@property (strong) NSNumber *previousTotal;
- (void)readUntil:(unsigned long long)end;
@end

@implementation TurnReader
- (instancetype)init {
    if ((self = [super init])) {
        _data = [@{@"events":[NSMutableArray array], @"tokens":NSNull.null} mutableCopy];
        _pending = [NSMutableSet set];
    }
    return self;
}

- (void)parse:(NSData *)line {
    NSDictionary *row = dict([NSJSONSerialization JSONObjectWithData:line options:0 error:nil]);
    NSString *type = string(row[@"type"]);
    NSDictionary *p = dict(row[@"payload"]);
    NSString *turn = string(p[@"turn_id"]);
    if (turn.length && ![turn isEqual:_data[@"id"]]) return;
    NSString *kind = string(p[@"type"]);
    long long at = [_data[@"seen"] longLongValue];
    NSString *stamp = string(row[@"timestamp"]);
    if (stamp.length) {
        static NSISO8601DateFormatter *formatter;
        if (!formatter) {
            formatter = [NSISO8601DateFormatter new];
            formatter.formatOptions = NSISO8601DateFormatWithInternetDateTime|NSISO8601DateFormatWithFractionalSeconds;
        }
        NSDate *date = [formatter dateFromString:stamp];
        if (date) at = MAX(at, (long long)date.timeIntervalSince1970);
        _data[@"seen"] = @(at);
    }
    if ([type isEqual:@"token_usage_record"]) {
        id total = dict(p[@"turn_token_usage"])[@"total_tokens"];
        if ([total isKindOfClass:NSNumber.class] && [total longLongValue] >= 0) {
            if (!_exact || [total longLongValue] > [_data[@"tokens"] longLongValue]) _data[@"tokens"] = total;
            _exact = YES;
        }
    } else if ([type isEqual:@"event_msg"]) {
        if ([kind isEqual:@"item_completed"]) {
            consumeItem(_data, dict(p[@"item"]), at);
        } else if ([kind isEqual:@"token_count"] && !_exact) {
            // A thread counter without a known baseline cannot be attributed to this turn.
            id v = dict(dict(p[@"info"])[@"total_token_usage"])[@"total_tokens"];
            if ([v isKindOfClass:NSNumber.class]) {
                if (_previousTotal && [v longLongValue] >= _previousTotal.longLongValue)
                    _data[@"tokens"] = @([v longLongValue] - _previousTotal.longLongValue);
                else if (!_previousTotal) _previousTotal = v;
            }
        } else if ([@[@"exec_approval_request",@"apply_patch_approval_request",@"request_user_input",
                      @"request_permissions"] containsObject:kind]) {
            _waiting = YES;
        } else if ([@[@"exec_command_end",@"patch_apply_end",@"request_user_input_response",
                      @"approval_resolved",@"task_complete",@"turn_aborted"] containsObject:kind]) {
            _waiting = NO;
        }
    } else if ([type isEqual:@"response_item"]) {
        NSString *name = string(p[@"name"]).lowercaseString;
        NSString *call = string(p[@"call_id"]);
        if ([kind isEqual:@"function_call"] || [kind isEqual:@"custom_tool_call"]) {
            if ([name isEqual:@"request_user_input"] && call.length) [_pending addObject:call];
            if ([name isEqual:@"apply_patch"]) mark(_data, 1, @"修改代码", nil, at);
            else if ([name hasSuffix:@"spawn_agent"]) mark(_data, 3, @"派出子助手", nil, at);
            else if ([name hasSuffix:@"wait_agent"]) mark(_data, 3, @"等待子助手", nil, at);
            else if ([name isEqual:@"exec"] || [name isEqual:@"exec_command"]) {
                NSString *snippet = cut(string(p[@"input"] ?: p[@"arguments"]), 450);
                if ([snippet containsString:@"tools.apply_patch("]) mark(_data, 1, @"修改代码", nil, at);
                else if ([snippet containsString:@"tools.web__run("]) mark(_data, 0, @"查阅网络资料", nil, at);
                else if ([snippet containsString:@"tools.exec_command("] || [name isEqual:@"exec_command"]) {
                    NSUInteger pos = [snippet rangeOfString:@"cmd"].location;
                    if (pos != NSNotFound) {
                        NSString *cmd = [[snippet substringFromIndex:pos+3] stringByTrimmingCharactersInSet:
                            [NSCharacterSet characterSetWithCharactersInString:@" :'\"`"]];
                        commandEvent(_data, @{@"command":cmd}, at);
                    }
                }
            }
        } else if ([kind hasSuffix:@"call_output"]) {
            [_pending removeObject:call];
            _waiting = NO;
        }
    }
}

- (void)readUntil:(unsigned long long)end {
    if (_offset >= end) return;
    FILE *f = fopen(_path.fileSystemRepresentation, "rb");
    if (!f) return;
    if (fseeko(f, (off_t)_offset, SEEK_SET) != 0) { fclose(f); return; }
    char *buf = NULL;
    size_t cap = 0;
    while (_offset < end) {
        ssize_t n = getline(&buf, &cap, f);
        if (n < 1 || buf[n-1] != '\n' || _offset+n > end) break;
        _offset += n;
        // Skip huge attachments and tool results. A partial final line is retried next poll.
        if (n > 4*1024*1024) continue;
        if (!strstr(buf, "\"type\":\"event_msg\"") && !strstr(buf, "\"type\":\"token_usage_record\"") &&
            !strstr(buf, "\"type\":\"response_item\"")) continue;
        @autoreleasepool { [self parse:[NSData dataWithBytesNoCopy:buf length:n freeWhenDone:NO]]; }
    }
    free(buf);
    fclose(f);
}
@end

@implementation Feed {
    NSString *_home;
    NSMutableDictionary<NSString *, TurnReader *> *_cache;
}

- (instancetype)initWithHome:(NSString *)home {
    if ((self = [super init])) {
        _home = [home stringByResolvingSymlinksInPath];
        _cache = [NSMutableDictionary dictionary];
    }
    return self;
}

- (NSDictionary *)snapshot {
    NSDate *date = [NSDate date];
    long long now = (long long)date.timeIntervalSince1970;
    long long day = (long long)[NSCalendar.currentCalendar startOfDayForDate:date].timeIntervalSince1970;
    NSMutableDictionary *meta = [NSMutableDictionary dictionary], *parents = [NSMutableDictionary dictionary];
    NSString *root = [[_home stringByAppendingPathComponent:@"sessions"] stringByAppendingString:@"/"];
    NSString *state = [_home stringByAppendingPathComponent:@"state_5.sqlite"];
    NSString *history = [_home stringByAppendingPathComponent:@"thread_history_1.sqlite"];
    BOOL ok = query(state, @"SELECT id,rollout_path,cwd,agent_nickname,agent_role,source FROM threads WHERE archived=0",
        ^(sqlite3_stmt *s) {
            NSString *path = [column(s,1) stringByStandardizingPath];
            if (![path hasPrefix:root] || ![path hasSuffix:@".jsonl"]) return;
            NSString *source = column(s,5);
            meta[column(s,0)] = @{@"path":path, @"project":cut(column(s,2).lastPathComponent ?: @"", 40),
                                  @"nick":cut(column(s,3), 22), @"role":cut(column(s,4), 24),
                                  @"child":@([source.lowercaseString containsString:@"subagent"] || [source.lowercaseString containsString:@"sub_agent"])};
        });
    if (ok) query(state, @"SELECT child_thread_id,parent_thread_id FROM thread_spawn_edges", ^(sqlite3_stmt *s) {
        parents[column(s,0)] = column(s,1);
    });
    NSMutableArray *turns = [NSMutableArray array];
    NSMutableSet *used = [NSMutableSet set];
    __block int missing = 0;
    NSString *sql = [NSString stringWithFormat:
        @"SELECT thread_id,turn_id,root_turn_id,status,started_at,completed_at,rollout_byte_offset,rollout_end_byte_offset "
         "FROM thread_turns WHERE started_at >= %lld OR (completed_at IS NULL AND started_at >= %lld) "
         "OR completed_at >= %lld ORDER BY started_at DESC", day, now-86400,day];
    if (ok) ok = query(history, sql, ^(sqlite3_stmt *s) {
        NSString *tid = column(s,0), *turn = column(s,1), *rt = column(s,2), *status = column(s,3);
        NSDictionary *m = meta[tid];
        if (!m || !turn.length) return;
        NSString *path = [m[@"path"] stringByResolvingSymlinksInPath];
        if (![path hasPrefix:root]) return;
        NSDictionary *info = [NSFileManager.defaultManager attributesOfItemAtPath:path error:nil];
        if (!info || sqlite3_column_type(s,6)==SQLITE_NULL) {missing++;return;}
        unsigned long long start = sqlite3_column_int64(s,6), end = sqlite3_column_int64(s,7);
        unsigned long long size = info.fileSize;
        if (start > size) {missing++;return;}
        long long began = sqlite3_column_int64(s,4), finished = sqlite3_column_int64(s,5);
        NSString *key = [NSString stringWithFormat:@"%@/%@",tid,turn];
        [used addObject:key];
        TurnReader *reader = self->_cache[key];
        if (!reader || reader.start != start || reader.offset>size || ![reader.path isEqual:path]) {
            reader = [TurnReader new];
            reader.path = path;
            reader.start = reader.offset = start;
            [reader.data addEntriesFromDictionary:@{@"id":turn,@"thread":tid,@"start":@(began),@"seen":@(began)}];
            self->_cache[key] = reader;
        }
        [reader readUntil:(end ? MIN(end,size) : size)];
        NSMutableDictionary *r = [reader.data mutableCopy];
        r[@"events"] = [reader.data[@"events"] copy];
        BOOL child = parents[tid] || [m[@"child"] boolValue] || (rt.length && ![rt isEqual:turn]);
        NSString *mode = @"unknown";
        if ([status isEqual:@"inProgress"]) {
            mode = reader.waiting || reader.pending.count ? @"waiting" :
                    (now-[r[@"seen"] longLongValue] > 600 ? @"quiet" : @"running");
        } else if ([status isEqual:@"completed"]) mode = @"done";
        else if ([status isEqual:@"interrupted"]) mode = @"stopped";
        else if ([status isEqual:@"failed"]) mode = @"failed";
        [r addEntriesFromDictionary:@{@"state":mode,@"end":@(finished),@"root":rt,@"child":@(child),
                                     @"parent":parents[tid] ?: @"",@"project":m[@"project"],@"nick":m[@"nick"],@"role":m[@"role"]}];
        [turns addObject:r];
    });
    if (ok) {
        for (NSString *key in _cache.allKeys) if (![used containsObject:key]) [_cache removeObjectForKey:key];
    }
    return @{@"now":@(now),@"day":@(day),@"ok":@(ok),@"missing":@(missing),@"turns":turns};
}
@end
