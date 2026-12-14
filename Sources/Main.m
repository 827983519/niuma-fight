#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "Feed.h"

static id visibleWindows(void) {
    NSArray *list = CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly |
                                      kCGWindowListExcludeDesktopElements, kCGNullWindowID));
    if (!list) return NSNull.null;
    int count = 0;
    for (NSDictionary *w in list) {
        if ([w[@"kCGWindowLayer"] intValue] != 0 ||
            ![@[@"ChatGPT", @"Codex"] containsObject:w[@"kCGWindowOwnerName"]]) continue;
        NSDictionary *b = w[@"kCGWindowBounds"];
        if ([b[@"Width"] doubleValue] >= 300 && [b[@"Height"] doubleValue] >= 220) count++;
    }
    return @(count);
}

@interface NightLine : NSObject <NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler>
@property (strong) NSWindow *window;
@property (strong) WKWebView *web;
@property (strong) Feed *feed;
@property (strong) NSTimer *timer;
@property (strong) NSSet *ids;
@property BOOL busy, compact;
@property NSRect normalFrame;
@end

@implementation NightLine
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSApp.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    NSMenu *main = [NSMenu new];
    NSMenu *app = [NSMenu new];
    [[main addItemWithTitle:@"" action:nil keyEquivalent:@""] setSubmenu:app];
    [app addItemWithTitle:@"关于夜班环线" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [app addItem:[NSMenuItem separatorItem]];
    [app addItemWithTitle:@"切换悬浮窗" action:@selector(toggleSize:) keyEquivalent:@"p"].target = self;
    [app addItemWithTitle:@"隐藏夜班环线" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItemWithTitle:@"最小化" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [app addItemWithTitle:@"关闭" action:@selector(performClose:) keyEquivalent:@"w"];
    [app addItemWithTitle:@"退出夜班环线" action:@selector(terminate:) keyEquivalent:@"q"];
    NSApp.mainMenu = main;
    _feed = [[Feed alloc] initWithHome:[NSHomeDirectory() stringByAppendingPathComponent:@".codex"]];
    NSRect visible = NSScreen.mainScreen.visibleFrame;
    NSRect frame = NSMakeRect(0,0, MIN(1072, visible.size.width-56), MIN(802, visible.size.height-68));
    _window = [[NSWindow alloc] initWithContentRect:frame styleMask:(NSWindowStyleMaskTitled |
                NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable)
                backing:NSBackingStoreBuffered defer:NO];
    _window.releasedWhenClosed = NO;
    _window.delegate = self;
    _window.title = @"夜班环线";
    _window.titlebarAppearsTransparent = YES;
    _window.backgroundColor = [NSColor colorWithSRGBRed:0.051 green:0.075 blue:0.14 alpha:1];
    _window.minSize = NSMakeSize(395, 475);
    [_window center];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandler:self name:@"line"];
    config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
    _web = [[WKWebView alloc] initWithFrame:frame configuration:config];
    _web.navigationDelegate = self;
    _web.underPageBackgroundColor = _window.backgroundColor;
    _window.contentView = _web;
    NSURL *dir = [NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"Web"];
    [_web loadFileURL:[dir URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:dir];
    [_window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}

- (void)toggleSize:(id)sender {
    if (_window.styleMask & NSWindowStyleMaskFullScreen) return;
    _compact = !_compact;
    NSRect target = _normalFrame;
    if (_compact) {
        _normalFrame = _window.frame;
        NSRect v = _window.screen.visibleFrame;
        CGFloat h = MIN(602, v.size.height-40);
        target = NSMakeRect(NSMaxX(v)-450, NSMaxY(v)-h-16, 432, h);
    }
    _window.level = _compact ? NSFloatingWindowLevel : NSNormalWindowLevel;
    _window.collectionBehavior = _compact ? NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary : NSWindowCollectionBehaviorDefault;
    [_window setFrame:target display:YES animate:YES];
    [_web evaluateJavaScript:(_compact ? @"window.setCompact(true)" : @"window.setCompact(false)") completionHandler:nil];
}

- (void)poll {
    if (_busy) return;
    _busy = YES;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
        @autoreleasepool {
            NSMutableDictionary *snapshot = [[self.feed snapshot] mutableCopy];
            snapshot[@"windows"] = visibleWindows();
            NSMutableSet *ids = [NSMutableSet set];
            for (NSDictionary *turn in snapshot[@"turns"]) [ids addObject:turn[@"thread"]];
            dispatch_async(dispatch_get_main_queue(), ^{
                self.ids = ids;
                [self.web callAsyncJavaScript:@"window.receive(data)" arguments:@{@"data":snapshot}
                      inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *error) {
                    self.busy = NO;
                    if (error) NSLog(@"页面同步失败 %ld", (long)error.code);
                }];
            });
        }
    });
}
- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)nav {
    [_timer invalidate];
    NSString *save = [NSUserDefaults.standardUserDefaults stringForKey:@"cityGame"] ?: @"";
    [webView callAsyncJavaScript:@"window.startNative(save,compact)" arguments:@{@"save":save,@"compact":@(_compact)}
        inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *error) {
        if (error) NSLog(@"页面启动失败 %ld", (long)error.code);
        [self poll];
        self.timer = [NSTimer scheduledTimerWithTimeInterval:1.8 repeats:YES block:^(NSTimer *t) { [self poll]; }];
        self.timer.tolerance = 0.2;
    }];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    [self.timer invalidate];
    self.busy = NO;
    [webView reload];
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    NSURL *url = action.request.URL;
    BOOL local = url.isFileURL && [url.lastPathComponent isEqual:@"index.html"] && [url.path hasPrefix:NSBundle.mainBundle.resourcePath];
    handler(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]) return;
    NSString *cmd = message.body[@"cmd"];
    NSString *value = message.body[@"value"];
    if (![cmd isKindOfClass:NSString.class]) return;
    if ([cmd isEqual:@"size"]) { [self toggleSize:nil]; return; }
    if (![value isKindOfClass:NSString.class]) return;
    if ([cmd isEqual:@"save"] && value.length < 1024*1024) {
        [NSUserDefaults.standardUserDefaults setObject:value forKey:@"cityGame"];
    } else if ([cmd isEqual:@"open"] && [_ids containsObject:value] && [[NSUUID alloc] initWithUUIDString:value]) {
        NSURL *url = [NSURL URLWithString:[@"codex://threads/" stringByAppendingString:value]];
        if (![NSWorkspace.sharedWorkspace openURL:url])
            [_web evaluateJavaScript:@"window.openFailed()" completionHandler:nil];
    }
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        NightLine *delegate = [NightLine new];
        app.delegate = delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}
