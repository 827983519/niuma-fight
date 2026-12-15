// Only compiled into the temporary test app. No real game writes.
- (void)runChecks {
    static int stage=0;
    if (stage++) return;
    [self.web evaluateJavaScript:@"[ready,!!feed.ok,feed.turns.length,feed.windows,g.total,document.querySelectorAll('.pin').length,document.querySelector('#back').naturalWidth, g.careers.length, !!document.querySelector('#mail img'), !!g.daily]"
       completionHandler:^(id value,NSError *err) {
        NSLog(@"feed ok, turn count, windows, issues, pins, image: %@ error: %@",value,err);
        if(err || ![value[0] boolValue] || [value[5] intValue]!=12 || [value[6] intValue]<100 ||
           [value[7] intValue]!=9 || ![value[8] boolValue] || ![value[9] boolValue]) exit(1);
        [self toggleSize:nil];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC),dispatch_get_main_queue(),^{
           [self.web evaluateJavaScript:@"dispatch('shop');dispatch('orders');[compact,innerWidth,innerHeight,panel.open,!!document.querySelector('.worker')]"
            completionHandler:^(id v,NSError *e) {
                NSLog(@"compact checks %@ err %@",v,e);
                if(e||![v[0] boolValue]||![v[3] boolValue]||![v[4] boolValue])exit(2);
                [self.window performClose:nil];
                if (self.window.visible)exit(3);
                [self restore:nil];[self toggleSize:nil];
                if(!self.window.visible||self.compact||!self.tray.button.title.length)exit(4);
                NSLog(@"native checks passed");
                [NSApp terminate:nil];
            }];
        });
    }];
}
