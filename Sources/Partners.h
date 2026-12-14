#import <Foundation/Foundation.h>

@interface Partners : NSObject
- (instancetype)initWithRoot:(NSString *)root;
- (NSDictionary *)snapshotAt:(long long)now day:(long long)day;
@end
NSString *HookConfiguration(NSString *source, NSString *executable);
int relayEvent(NSString *root, NSString *source, NSString *event);
