#import "../Sources/Feed.h"
#import "../Sources/Partners.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2)return 1;
        NSString *root=@(argv[1]);
        if(argc==4)return relayEvent(root,@(argv[2]),@(argv[3]));
        Feed *feed=[[Feed alloc]initWithHome:[root stringByAppendingPathComponent:@".codex"]];
        Partners *partners=[[Partners alloc]initWithRoot:root];
        NSDictionary *f=[feed snapshot];
        long long now=[f[@"now"] longLongValue],day=[f[@"day"] longLongValue];
        NSDictionary *p=[partners snapshotAt:now day:day];
        NSArray *turns=[f[@"turns"] arrayByAddingObjectsFromArray:p[@"turns"]];
        NSCAssert([f[@"turns"]isEqual:[feed snapshot][@"turns"]],@"repeat read changed");
        NSDictionary *config=@{@"Trae":HookConfiguration(@"Trae",@"/tmp/it's mine.app/bin"),
                               @"Cursor":HookConfiguration(@"Cursor",@"/tmp/bin")};
        NSData *bytes=[NSJSONSerialization dataWithJSONObject:@{@"turns":turns,@"config":config} options:0 error:nil];
        fwrite(bytes.bytes,1,bytes.length,stdout);
    }
}
