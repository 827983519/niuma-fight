#import <Foundation/Foundation.h>

// A projection of local desktop metadata. No commands or message bodies are returned.
@interface Feed : NSObject
- (instancetype)initWithHome:(NSString *)home;
- (NSDictionary *)snapshot;
@end
