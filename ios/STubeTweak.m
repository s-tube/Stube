#import <UIKit/UIKit.h>
#import <objc/runtime.h>

@interface STubeTweak : NSObject
@end

@implementation STubeTweak

+ (void)load {
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        [self hookBackgroundPlayback];
        [self hookAdBlock];
        [self hookHideShorts];
        [self applyNeonTheme];
    });
}

// 1. Фоновое воспроизведение
+ (void)hookBackgroundPlayback {
    NSArray *classes = @[@"YTSingleVideo", @"YTPlaybackConfig", @"YTPlayerViewController"];
    SEL bgSelector = NSSelectorFromString(@"isBackgroundable");
    for (NSString *clsName in classes) {
        Class cls = objc_getClass([clsName UTF8String]);
        if (!cls) continue;
        Method m = class_getInstanceMethod(cls, bgSelector);
        if (m) {
            IMP imp = imp_implementationWithBlock(^BOOL(id self) { return YES; });
            method_setImplementation(m, imp);
        }
    }
}

// 2. Блокировка рекламы (отключение рекламных слотов)
+ (void)hookAdBlock {
    Class adSlotClass = objc_getClass("YTAdSlot");
    if (adSlotClass) {
        SEL isAdSel = NSSelectorFromString(@"isAd");
        Method m = class_getInstanceMethod(adSlotClass, isAdSel);
        if (m) {
            IMP imp = imp_implementationWithBlock(^BOOL(id self) { return NO; });
            method_setImplementation(m, imp);
        }
    }
}

// 3. Скрытие вкладки Shorts в нижней панели
+ (void)hookHideShorts {
    Class pivotClass = objc_getClass("YTPivotBarViewController");
    if (!pivotClass) return;
    SEL viewDidAppear = @selector(viewDidAppear:);
    Method orig = class_getInstanceMethod(pivotClass, viewDidAppear);
    if (!orig) return;

    void (*origIMP)(id, SEL, BOOL) = (void (*)(id, SEL, BOOL))method_getImplementation(orig);
    IMP newIMP = imp_implementationWithBlock(^(id self, BOOL animated) {
        origIMP(self, viewDidAppear, animated);
        UIView *view = [self valueForKey:@"view"];
        for (UIView *sub in view.subviews) {
            for (UIView *item in sub.subviews) {
                NSString *acc = item.accessibilityIdentifier ?: @"";
                if ([acc.lowercaseString containsString:@"shorts"] || [acc.lowercaseString containsString:@"reel"]) {
                    item.hidden = YES;
                }
            }
        }
    });
    method_setImplementation(orig, newIMP);
}

// 4. Фирменный неоновый акцент STube (#00FF66)
+ (void)applyNeonTheme {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        UIColor *stubeNeon = [UIColor colorWithRed:0.0 green:1.0 blue:0.4 alpha:1.0];
        for (UIWindowScene *scene in [UIApplication sharedApplication].connectedScenes) {
            if ([scene isKindOfClass:[UIWindowScene class]]) {
                for (UIWindow *window in scene.windows) {
                    window.tintColor = stubeNeon;
                }
            }
        }
    });
}

@end
