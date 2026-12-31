#import <UIKit/UIKit.h>
#import <objc/runtime.h>

@interface STubeManager : NSObject
@property (nonatomic, strong) UIButton *fabButton;
@property (nonatomic, assign) BOOL amoledEnabled;
@property (nonatomic, assign) BOOL hideShortsEnabled;
@property (nonatomic, assign) BOOL sponsorBlockEnabled;
@property (nonatomic, copy) NSString *lastVideoID;
@property (nonatomic, strong) NSArray<NSDictionary *> *sponsorSegments;
+ (instancetype)shared;
@end

@implementation STubeManager

+ (instancetype)shared {
    static STubeManager *instance = nil;
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        instance = [[STubeManager alloc] init];
        NSUserDefaults *ud = [NSUserDefaults standardUserDefaults];
        instance.amoledEnabled = [ud objectForKey:@"stube_amoled"] ? [ud boolForKey:@"stube_amoled"] : YES;
        instance.hideShortsEnabled = [ud objectForKey:@"stube_shorts"] ? [ud boolForKey:@"stube_shorts"] : YES;
        instance.sponsorBlockEnabled = [ud objectForKey:@"stube_sponsor"] ? [ud boolForKey:@"stube_sponsor"] : YES;
    });
    return instance;
}

- (UIWindow *)activeWindow {
    for (UIWindowScene *scene in [UIApplication sharedApplication].connectedScenes) {
        if (scene.activationState == UISceneActivationStateForegroundActive && [scene isKindOfClass:[UIWindowScene class]]) {
            for (UIWindow *w in scene.windows) {
                if (w.isKeyWindow) return w;
            }
            return scene.windows.firstObject;
        }
    }
    return nil;
}

- (void)setupFloatingButton {
    UIWindow *win = [self activeWindow];
    if (!win) return;

    if (!self.fabButton) {
        UIButton *btn = [UIButton buttonWithType:UIButtonTypeCustom];
        btn.frame = CGRectMake(win.bounds.size.width - 62, win.bounds.size.height - 150, 46, 46);
        btn.backgroundColor = [UIColor colorWithRed:0.04 green:0.05 blue:0.09 alpha:0.95];
        btn.layer.cornerRadius = 23;
        btn.layer.borderWidth = 2.0;
        btn.layer.borderColor = [UIColor colorWithRed:0.0 green:1.0 blue:0.4 alpha:1.0].CGColor;
        btn.layer.shadowColor = [UIColor colorWithRed:0.0 green:1.0 blue:0.4 alpha:1.0].CGColor;
        btn.layer.shadowRadius = 8.0;
        btn.layer.shadowOpacity = 0.8;
        btn.layer.shadowOffset = CGSizeZero;
        [btn setTitle:@"⚡" forState:UIControlStateNormal];
        btn.titleLabel.font = [UIFont systemFontOfSize:20];
        [btn addTarget:self action:@selector(openMenu) forControlEvents:UIControlEventTouchUpInside];

        UIPanGestureRecognizer *pan = [[UIPanGestureRecognizer alloc] initWithTarget:self action:@selector(handleDrag:)];
        [btn addGestureRecognizer:pan];
        self.fabButton = btn;
    }

    if (self.fabButton.superview != win) {
        [win addSubview:self.fabButton];
    }
    [win bringSubviewToFront:self.fabButton];
}

- (void)handleDrag:(UIPanGestureRecognizer *)pan {
    UIView *v = pan.view;
    CGPoint delta = [pan translationInView:v.superview];
    v.center = CGPointMake(v.center.x + delta.x, v.center.y + delta.y);
    [pan setTranslation:CGPointZero inView:v.superview];
}

- (void)openMenu {
    UIWindow *win = [self activeWindow];
    UIViewController *topVC = win.rootViewController;
    while (topVC.presentedViewController) {
        topVC = topVC.presentedViewController;
    }
    if (!topVC) return;

    NSString *title = @"⚡ STube Studio iOS";
    NSString *msg = [NSString stringWithFormat:@"AMOLED Black: %@\nСкрыть Shorts: %@\nSponsorBlock: %@",
                     self.amoledEnabled ? @"ВКЛ ✅" : @"ВЫКЛ ❌",
                     self.hideShortsEnabled ? @"ВКЛ ✅" : @"ВЫКЛ ❌",
                     self.sponsorBlockEnabled ? @"ВКЛ ✅" : @"ВЫКЛ ❌"];

    UIAlertController *alert = [UIAlertController alertControllerWithTitle:title message:msg preferredStyle:UIAlertControllerStyleActionSheet];
    NSUserDefaults *ud = [NSUserDefaults standardUserDefaults];

    [alert addAction:[UIAlertAction actionWithTitle:@"🖤 Переключить AMOLED Black" style:UIAlertActionStyleDefault handler:^(UIAlertAction * _Nonnull action) {
        self.amoledEnabled = !self.amoledEnabled;
        [ud setBool:self.amoledEnabled forKey:@"stube_amoled"];
        [self applyVisualTweaks];
    }]];

    [alert addAction:[UIAlertAction actionWithTitle:@"✂️ Переключить скрытие Shorts" style:UIAlertActionStyleDefault handler:^(UIAlertAction * _Nonnull action) {
        self.hideShortsEnabled = !self.hideShortsEnabled;
        [ud setBool:self.hideShortsEnabled forKey:@"stube_shorts"];
        [self applyVisualTweaks];
    }]];

    [alert addAction:[UIAlertAction actionWithTitle:@"🟢 Переключить SponsorBlock" style:UIAlertActionStyleDefault handler:^(UIAlertAction * _Nonnull action) {
        self.sponsorBlockEnabled = !self.sponsorBlockEnabled;
        [ud setBool:self.sponsorBlockEnabled forKey:@"stube_sponsor"];
    }]];

    [alert addAction:[UIAlertAction actionWithTitle:@"Закрыть" style:UIAlertActionStyleCancel handler:nil]];

    if (alert.popoverPresentationController) {
        alert.popoverPresentationController.sourceView = self.fabButton;
        alert.popoverPresentationController.sourceRect = self.fabButton.bounds;
    }
    [topVC presentViewController:alert animated:YES completion:nil];
}

- (void)applyVisualTweaks {
    UIWindow *win = [self activeWindow];
    if (!win) return;
    UIColor *neon = [UIColor colorWithRed:0.0 green:1.0 blue:0.4 alpha:1.0];
    win.tintColor = neon;
    if (self.amoledEnabled) {
        win.backgroundColor = [UIColor blackColor];
        [self paintDarkViews:win];
    }
}

- (void)paintDarkViews:(UIView *)view {
    for (UIView *sub in view.subviews) {
        if (sub == self.fabButton) continue;
        NSString *cls = NSStringFromClass([sub class]);
        if ([cls containsString:@"CollectionView"] || [cls containsString:@"PivotBar"] || [cls containsString:@"Header"] || [cls containsString:@"Background"]) {
            sub.backgroundColor = [UIColor blackColor];
        }
        if (self.hideShortsEnabled && ([cls containsString:@"PivotBarItem"] || [cls containsString:@"Reel"])) {
            NSString *acc = [sub.accessibilityIdentifier lowercaseString] ?: @"";
            NSString *lbl = [sub.accessibilityLabel lowercaseString] ?: @"";
            if ([acc containsString:@"shorts"] || [lbl containsString:@"shorts"]) {
                sub.hidden = YES;
            }
        }
        [self paintDarkViews:sub];
    }
}

@end

@interface STubeTweak : NSObject
@end

@implementation STubeTweak

+ (void)load {
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        [self hookBackgroundPlayback];
        dispatch_async(dispatch_get_main_queue(), ^{
            [NSTimer scheduledTimerWithTimeInterval:1.5 repeats:YES block:^(NSTimer * _Nonnull timer) {
                [[STubeManager shared] setupFloatingButton];
                [[STubeManager shared] applyVisualTweaks];
            }];
        });
    });
}

+ (void)hookBackgroundPlayback {
    NSArray *classes = @[@"YTSingleVideo", @"YTPlaybackConfig", @"YTPlayerViewController", @"YTIPlayerResponse"];
    SEL bgSel = NSSelectorFromString(@"isBackgroundable");
    for (NSString *name in classes) {
        Class cls = objc_getClass([name UTF8String]);
        if (!cls) continue;
        Method m = class_getInstanceMethod(cls, bgSel);
        if (m) {
            IMP imp = imp_implementationWithBlock(^BOOL(id self) { return YES; });
            method_setImplementation(m, imp);
        }
    }
}

@end
