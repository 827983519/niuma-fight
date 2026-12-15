#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "Feed.h"
#import "Partners.h"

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

@interface Niuma : NSObject <NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler>
@property (strong) NSWindow *window;
@property (strong) WKWebView *web;
@property (strong) Feed *feed;
@property (strong) Partners *partners;
@property (strong) NSTimer *timer;
@property (strong) NSSet *ids;
@property BOOL busy, compact;
@property (strong) NSStatusItem *tray;
@property (strong) NSDate *lastPoll;
@property (copy) NSDictionary *lastFrame;
@property NSRect normalFrame;
@end

@implementation Niuma
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    NSApp.appearance = [NSAppearance appearanceNamed:NSAppearanceNameAqua];
    NSMenu *main = [NSMenu new];
    NSMenu *app = [NSMenu new];
    [[main addItemWithTitle:@"" action:nil keyEquivalent:@""] setSubmenu:app];
    [app addItemWithTitle:@"关于NIUMA FIGHT" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [app addItem:[NSMenuItem separatorItem]];
    [app addItemWithTitle:@"切换悬浮窗" action:@selector(toggleSize:) keyEquivalent:@"p"].target = self;
    [app addItemWithTitle:@"隐藏NIUMA FIGHT" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItemWithTitle:@"最小化" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [app addItemWithTitle:@"关闭" action:@selector(performClose:) keyEquivalent:@"w"];
    [app addItemWithTitle:@"退出NIUMA FIGHT" action:@selector(terminate:) keyEquivalent:@"q"];
    NSApp.mainMenu = main;
    NSMenu *edit = [NSMenu new];
    [[main addItemWithTitle:@"编辑" action:nil keyEquivalent:@""] setSubmenu:edit];
    [edit addItemWithTitle:@"撤销" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"复制" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
    _tray = [NSStatusBar.systemStatusBar statusItemWithLength:NSVariableStatusItemLength];
    _tray.button.title = @" 异界";
    _tray.button.image = [NSImage imageWithSystemSymbolName:@"building.2.fill" accessibilityDescription:@"NIUMA FIGHT"];
    _tray.button.target = self;
    _tray.button.action = @selector(restore:);
    _tray.button.toolTip = @"打开 NIUMA FIGHT";
    _partners = [[Partners alloc] initWithRoot:NSHomeDirectory()];
    _feed = [[Feed alloc] initWithHome:[NSHomeDirectory() stringByAppendingPathComponent:@".codex"]];
    NSRect visible = NSScreen.mainScreen.visibleFrame;
    NSRect frame = NSMakeRect(0,0, MIN(1072, visible.size.width-56), MIN(802, visible.size.height-68));
    _window = [[NSWindow alloc] initWithContentRect:frame styleMask:(NSWindowStyleMaskTitled |
                NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable)
                backing:NSBackingStoreBuffered defer:NO];
    _window.releasedWhenClosed = NO;
    _window.delegate = self;
    _window.title = @"NIUMA FIGHT";
    _window.titlebarAppearsTransparent = YES;
    _window.backgroundColor = [NSColor colorWithSRGBRed:0.76 green:0.91 blue:0.95 alpha:1];
    _window.minSize = NSMakeSize(390, 468);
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
        CGFloat h = MIN(488, v.size.height-40);
        target = NSMakeRect(NSMaxX(v)-450, NSMaxY(v)-h-16, 432, h);
    }
    _window.level = _compact ? NSFloatingWindowLevel : NSNormalWindowLevel;
    _window.collectionBehavior = _compact ? NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary : NSWindowCollectionBehaviorDefault;
    [_window setFrame:target display:YES animate:YES];
    [_web evaluateJavaScript:(_compact ? @"window.setCompact(true)" : @"window.setCompact(false)") completionHandler:nil];
}

- (void)restore:(id)sender {
    if (_window.miniaturized) [_window deminiaturize:nil];
    [_window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    [self poll];
}
- (BOOL)applicationShouldHandleReopen:(NSApplication *)sender hasVisibleWindows:(BOOL)flag {
    [self restore:nil]; return YES;
}
- (BOOL)windowShouldClose:(NSWindow *)sender {
    [sender orderOut:nil]; return NO;
}
- (void)windowDidChangeOcclusionState:(NSNotification *)notification {
    BOOL visible = (_window.occlusionState & NSWindowOcclusionStateVisible) != 0;
    [_web evaluateJavaScript:visible ? @"window.setSleeping?.(false)" : @"window.setSleeping?.(true)" completionHandler:nil];
    if (visible) _lastPoll = nil;
}
- (void)updateTray:(NSDictionary *)snapshot {
    int count=0,children=0,wait=0;
    for (NSDictionary *item in snapshot[@"turns"]) {
        if ([item[@"state"] isEqual:@"waiting"]) wait++;
        if ([item[@"state"] isEqual:@"running"]) {
            if ([item[@"child"] boolValue]) children++;
            else count++;
        }
    }
    NSString *summary = [NSString stringWithFormat:@" %d  ·  %d 子",count,children];
    if (wait) summary = [summary stringByAppendingFormat:@"  !%d",wait];
    if (![snapshot[@"ok"] boolValue]) summary = @" —";
    _tray.button.title = summary;
    _tray.button.toolTip = [NSString stringWithFormat:@"NIUMA FIGHT · %d 个主任务，%d 个子助手，%d 个等确认。点击打开",count,children,wait];
}
- (void)poll {
    if (_busy) return;
    if (!(_window.occlusionState & NSWindowOcclusionStateVisible) && _lastPoll && _lastPoll.timeIntervalSinceNow > -6) return;
    _lastPoll = [NSDate date];
    _busy = YES;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
        @autoreleasepool {
            NSMutableDictionary *snapshot = [[self.feed snapshot] mutableCopy];
            NSDictionary *extra = [self.partners snapshotAt:[snapshot[@"now"] longLongValue] day:[snapshot[@"day"] longLongValue]];
            BOOL codex = [snapshot[@"ok"] boolValue];
            snapshot[@"windows"] = visibleWindows();
            snapshot[@"available"] = [extra[@"available"] arrayByAddingObjectsFromArray:codex?@[@"Codex"]:@[]];
            snapshot[@"ok"] = @(codex || [extra[@"turns"] count]>0);
            snapshot[@"missing"] = @([snapshot[@"missing"] intValue]+[extra[@"missing"] intValue]);
            snapshot[@"turns"] = [[(codex?snapshot[@"turns"]:@[]) arrayByAddingObjectsFromArray:extra[@"turns"]]
               sortedArrayUsingComparator:^NSComparisonResult(NSDictionary *a, NSDictionary *b) { return [b[@"start"] compare:a[@"start"]]; }];
            NSMutableSet *ids = [NSMutableSet set];
            for (NSDictionary *turn in snapshot[@"turns"]) if(!turn[@"source"]) [ids addObject:turn[@"thread"]];
            dispatch_async(dispatch_get_main_queue(), ^{
                self.ids = ids;
                NSMutableDictionary *stable = [snapshot mutableCopy];
                stable[@"now"] = @([snapshot[@"now"] longLongValue]/60);
                if ([stable isEqual:self.lastFrame]) { self.busy=NO; return; }
                [self updateTray:snapshot];
                [self.web callAsyncJavaScript:@"window.receive(data)" arguments:@{@"data":snapshot}
                      inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *error) {
                    self.busy = NO;
                    if (error) NSLog(@"页面同步失败 %@",error.localizedDescription);
                    else self.lastFrame = stable;
#ifdef LOCAL_CHECK
                    [self runChecks];
#endif
                }];
            });
        }
    });
}
- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)nav {
    [_timer invalidate];
    _lastFrame = nil;
#ifdef LOCAL_CHECK
    NSString *save = @"";
#else
    NSString *save = [NSUserDefaults.standardUserDefaults stringForKey:@"riftGame"] ?: @"";
#endif
    [webView callAsyncJavaScript:@"window.startNative(save,compact)" arguments:@{@"save":save,@"compact":@(_compact)}
        inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *error) {
        if (error) NSLog(@"页面启动失败 %@",error);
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
    if ([cmd isEqual:@"hookConfig"]) {
        NSString *cfg=HookConfiguration(value,NSBundle.mainBundle.executablePath);
        if (cfg) {
            [NSPasteboard.generalPasteboard clearContents];
            [NSPasteboard.generalPasteboard setString:cfg forType:NSPasteboardTypeString];
            [_web evaluateJavaScript:@"window.copiedConfig()" completionHandler:nil];
        }
    } else if ([cmd isEqual:@"save"] && value.length < 1024*1024) {
#ifdef LOCAL_CHECK
        return;
#endif
        [NSUserDefaults.standardUserDefaults setObject:value forKey:@"riftGame"];
    } else if ([cmd isEqual:@"open"] && [_ids containsObject:value] && [[NSUUID alloc] initWithUUIDString:value]) {
        NSURL *url = [NSURL URLWithString:[@"codex://threads/" stringByAppendingString:value]];
        if (![NSWorkspace.sharedWorkspace openURL:url])
            [_web evaluateJavaScript:@"window.openFailed()" completionHandler:nil];
    }
}
#ifdef LOCAL_CHECK
#include "../Tests/window-check.inc"
#endif
@end

int main(int argc,char **argv) {
    @autoreleasepool {
        if(argc==4&&!strcmp(argv[1],"--relay"))return relayEvent(NSHomeDirectory(),@(argv[2]),@(argv[3]));
        NSApplication *app = NSApplication.sharedApplication;
        Niuma *delegate = [Niuma new];
        app.delegate = delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}
