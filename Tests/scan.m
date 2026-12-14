#import "../Sources/Feed.h"
int main(int argc, char **argv) {
    @autoreleasepool {
        NSString *home = argc > 1 ? @(argv[1]) : [NSHomeDirectory() stringByAppendingPathComponent:@".codex"];
        Feed *feed = [[Feed alloc] initWithHome:home];
        NSDictionary *data = [feed snapshot];
        if (![data[@"ok"] boolValue]) { printf("local feed unavailable\n"); return 1; }
        for (NSDictionary *t in data[@"turns"]) {
            printf("%s %s, %s tokens, %lu recent actions, latest %s, public progress: %s\n",
              [t[@"child"] boolValue] ? "branch" : "main", [t[@"state"] UTF8String],
              [[t[@"tokens"] description] UTF8String], (unsigned long)[t[@"events"] count],
              [[t[@"events"] lastObject][@"name"] UTF8String] ?: "-", t[@"note"] ? "yes" : "no");
        }
        NSDictionary *again = [feed snapshot];
        printf("Repeat count %lu\n",(unsigned long)[again[@"turns"] count]);
        return 0;
    }
}
