package com.meadowmarket.littles;

import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.BitmapFactory;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.ServerSideVerificationOptions;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.ump.*;
import java.util.UUID;

/** Owner-bound labelled banners; suspend between rounds, dispose once at resource retirement. */
@CapacitorPlugin(name="LittlesAds")
public class LittlesAdsPlugin extends LittlesPlayPlugin {
    private ConsentInformation consent;
    private boolean adsInitialized=false;
    private BannerSlot currentBanner, homeBanner, sceneBanner;
    private int bannerOwnerEpoch=0, bannerSerial=0, bannerTraceCount=0;
    private String sceneOwner=null,sceneMode="legacy";
    private int sceneSequence=0;
    private long sceneRenewed=0;
    private SceneBannerLayout sceneFit;
    private final Handler sceneTimer=new Handler(Looper.getMainLooper());
    private final Runnable expireScene=()->{
        if(android.os.SystemClock.elapsedRealtime()-sceneRenewed>=1400)hide();
    };
    private int rewardGeneration=0;
    private PluginCall rewardCall;
    private RewardedInterstitialAd rewardAd;
    private boolean rewardShowing=false,rewardEarned=false;
    private AdLifecycle rewardTrace;
    private int rewardDiagnosticSequence=0;
    private final Handler rewardTimer=new Handler(Looper.getMainLooper());
    private final View.OnLayoutChangeListener resize=(view,left,top,right,bottom,oldLeft,oldTop,oldRight,oldBottom)->{
        if(currentBanner!=null && (right-left!=oldRight-oldLeft||bottom-top!=oldBottom-oldTop))hide();
    };
    @Override public void load(){getBridge().getWebView().addOnLayoutChangeListener(resize);}
    @PluginMethod public void consent(PluginCall call){trusted(call,()->{
        // Set before SDK initialization or the first ad request. No mediation SDKs.
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
            .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
            .setTagForChildDirectedTreatment(RequestConfiguration.TAG_FOR_CHILD_DIRECTED_TREATMENT_TRUE)
            .setTagForUnderAgeOfConsent(RequestConfiguration.TAG_FOR_UNDER_AGE_OF_CONSENT_TRUE)
            .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
        consent=UserMessagingPlatform.getConsentInformation(getContext());
        ConsentRequestParameters params=new ConsentRequestParameters.Builder().setTagForUnderAgeOfConsent(true).build();
        consent.requestConsentInfoUpdate(getActivity(),params,
            ()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(),error->resolveConsent(call,"form",error)),
            error->resolveConsent(call,"update",error));
    });}
    private void resolveConsent(PluginCall call,String stage,FormError error){
        // UMP may still permit ads using valid prior-session consent after a refresh error.
        // Always use the SDK's current decision; never infer consent from success or failure.
        boolean allowed=consent.canRequestAds();
        if(!allowed){bannerOwnerEpoch++;sceneMode="none";releaseAllBanners();}
        JSObject value=new JSObject();value.put("canRequestAds",allowed);
        value.put("privacyOptionsRequired",consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
        value.put("consentErrorStage",error==null?"none":stage);
        value.put("consentErrorCode",error==null?0:error.getErrorCode());
        if(allowed&&!adsInitialized){MobileAds.initialize(getContext(),status->{});adsInitialized=true;}
        call.resolve(value);
    }
    private static final class BannerSlot {
        final String kind;
        final LinearLayout holder;
        final AdView ad;
        final BannerViewState state;
        final int widthDp, serial;
        boolean paused;
        BannerSlot(String kind,LinearLayout holder,AdView ad,int epoch,int widthDp,int serial){
            this.kind=kind;this.holder=holder;this.ad=ad;this.widthDp=widthDp;this.serial=serial;
            this.state=new BannerViewState(epoch);
            holder.setVisibility(View.INVISIBLE);
        }
    }
    private void bannerTrace(String event,BannerSlot slot){
        if(slot==null||bannerTraceCount++>=64)return;
        android.util.Log.i("LittlesBanner","native="+BuildConfig.VERSION_CODE
            +" event="+event+" kind="+slot.kind+" phase="+slot.state.phase()
            +" epoch="+bannerOwnerEpoch+" view="+slot.serial);
    }
    private boolean bannerDisplayAllowed(){
        if(getActivity()==null||getActivity().isFinishing()||getActivity().isDestroyed()
                ||!getActivity().hasWindowFocus()||consent==null||!consent.canRequestAds()
                ||rewardCall!=null||rewardShowing)return false;
        android.webkit.WebView web=getBridge()==null?null:getBridge().getWebView();
        if(web==null||!web.isAttachedToWindow())return false;
        String url=web.getUrl();if(url==null)return false;
        android.net.Uri page=android.net.Uri.parse(url);
        return "https".equals(page.getScheme())&&"sponsorsorter.com".equals(page.getHost())
            &&page.getPath()!=null&&page.getPath().startsWith("/meadow-market-littles/");
    }
    private void parkBanner(BannerSlot slot){
        if(slot==null||slot.state.phase()==BannerViewState.Phase.RETIRED)return;
        boolean wasVisible=slot.state.hide();
        slot.holder.setVisibility(View.INVISIBLE);
        if(!slot.paused){slot.ad.pause();slot.paused=true;}
        if(wasVisible){
            bannerTrace("park",slot);
            JSObject value=new JSObject();value.put("kind",slot.kind);notifyListeners("bannerHidden",value);
        }
    }
    /** A minigame/idle/background transition suspends a view; it is not disposal. */
    private void hide(){sceneTimer.removeCallbacks(expireScene);parkBanner(currentBanner);}
    private void selectBanner(BannerSlot slot){
        if(currentBanner!=slot){parkBanner(currentBanner);currentBanner=slot;}
        slot.state.requestShow(bannerOwnerEpoch);
    }
    private void retireBanner(BannerSlot slot){
        if(slot==null||slot.state.phase()==BannerViewState.Phase.RETIRED)return;
        parkBanner(slot);
        if(!slot.state.retire())return;
        if(currentBanner==slot)currentBanner=null;
        if(homeBanner==slot)homeBanner=null;
        if(sceneBanner==slot)sceneBanner=null;
        slot.ad.setAdListener(null);
        if(slot.ad.getParent() instanceof ViewGroup)((ViewGroup)slot.ad.getParent()).removeView(slot.ad);
        if(slot.holder.getParent() instanceof ViewGroup)((ViewGroup)slot.holder.getParent()).removeView(slot.holder);
        slot.ad.destroy();
        bannerTrace("retire",slot);
    }
    private void releaseAllBanners(){
        sceneTimer.removeCallbacks(expireScene);
        retireBanner(homeBanner);retireBanner(sceneBanner);currentBanner=null;
    }
    private void listenForBanner(BannerSlot slot){
        slot.ad.setAdListener(new AdListener(){
            @Override public void onAdLoaded(){
                if(!slot.state.onLoaded(bannerOwnerEpoch))return;
                bannerTrace("loaded",slot);
                if(currentBanner==slot){if("home".equals(slot.kind))mountHome();else mountScene();}
            }
            @Override public void onAdFailedToLoad(LoadAdError error){
                if(!slot.state.ownedBy(bannerOwnerEpoch))return;
                boolean relevant=currentBanner==slot;retireBanner(slot);
                if(relevant)notifyListeners("bannerUnavailable",new JSObject());
            }
        });
    }
    private boolean mountBanner(BannerSlot slot,FrameLayout.LayoutParams layout){
        if(slot==null||currentBanner!=slot||!slot.state.canShow(bannerOwnerEpoch)
                ||!bannerDisplayAllowed())return false;
        FrameLayout root=getActivity().findViewById(android.R.id.content);
        if(slot.holder.getParent()==null){root.addView(slot.holder,layout);bannerTrace("attach",slot);}
        else{
            if(slot.holder.getParent()!=root)return false;
            FrameLayout.LayoutParams old=(FrameLayout.LayoutParams)slot.holder.getLayoutParams();
            if(old.width!=layout.width||old.height!=layout.height||old.gravity!=layout.gravity
                    ||old.leftMargin!=layout.leftMargin||old.topMargin!=layout.topMargin)slot.holder.setLayoutParams(layout);
        }
        boolean wasVisible=slot.state.phase()==BannerViewState.Phase.VISIBLE;
        if(!slot.state.show(bannerOwnerEpoch))return false;
        if(!wasVisible){
            slot.holder.setVisibility(View.VISIBLE);
            if(slot.paused){slot.ad.resume();slot.paused=false;}
            bannerTrace("visible",slot);
        }
        return true;
    }
    @PluginMethod public void hideBanner(PluginCall call){trusted(call,()->{hide();call.resolve();});}
    @PluginMethod public void showBanner(PluginCall call){trusted(call,()->{
        if(sceneOwner!=null){call.reject("Use the current banner contract.");return;}
        showHomeBanner(call);
    });}
    private void showHomeBanner(PluginCall call){
        if(Boolean.TRUE.equals(call.getBoolean("demoOnly",false))&&!BuildConfig.LITTLES_ADS_DEMO){hide();call.reject("Use the acceptance build for private ad tests.");return;}
        if(consent==null||!consent.canRequestAds()){hide();call.reject("Advertising is not ready.");return;}
        String unit=BuildConfig.LITTLES_ADS_DEMO?"ca-app-pub-3940256099942544/9214589741":BuildConfig.LITTLES_BANNER_AD_UNIT;
        if(unit.isEmpty()){hide();call.reject("No advertisement is configured.");return;}
        float density=getContext().getResources().getDisplayMetrics().density;
        FrameLayout root=getActivity().findViewById(android.R.id.content);
        TextView label=new TextView(getContext());label.setText("Advertisement");label.setTextColor(Color.rgb(92,105,90));label.setTextSize(12);label.setTypeface(Typeface.DEFAULT,Typeface.BOLD);label.setGravity(Gravity.CENTER);label.setSingleLine(true);
        label.measure(View.MeasureSpec.UNSPECIFIED,View.MeasureSpec.UNSPECIFIED);
        BannerLayout fit=BannerLayout.fit(Math.min(root.getWidth(),getBridge().getWebView().getWidth()),density,label.getMeasuredWidth());
        if(fit==null){hide();call.reject("Not enough room for an advertisement.");return;}
        if(homeBanner!=null&&homeBanner.widthDp!=fit.adWidthDp)retireBanner(homeBanner);
        if(homeBanner==null){
            LinearLayout holder=new LinearLayout(getContext());holder.setOrientation(LinearLayout.VERTICAL);holder.setGravity(Gravity.CENTER);
            GradientDrawable surface=new GradientDrawable();surface.setColor(Color.rgb(250,248,242));surface.setStroke(Math.max(1,(int)density),Color.rgb(214,222,208));
            surface.setCornerRadii(new float[]{16*density,16*density,16*density,16*density,0,0,0,0});holder.setBackground(surface);holder.setElevation(6*density);
            holder.setPadding((int)(BannerLayout.HORIZONTAL_INSET_DP*density),(int)(8*density),(int)(BannerLayout.HORIZONTAL_INSET_DP*density),(int)(8*density));
            LinearLayout row=new LinearLayout(getContext());row.setOrientation(fit.inlineLabel?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);row.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams labelLayout=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            if(fit.inlineLabel)labelLayout.setMarginEnd((int)(BannerLayout.LABEL_GAP_DP*density));else labelLayout.bottomMargin=(int)(6*density);
            row.addView(label,labelLayout);
            AdView ad=new AdView(getContext());ad.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(getContext(),fit.adWidthDp));ad.setAdUnitId(unit);row.addView(ad);holder.addView(row);
            homeBanner=new BannerSlot("home",holder,ad,bannerOwnerEpoch,fit.adWidthDp,++bannerSerial);
            selectBanner(homeBanner);listenForBanner(homeBanner);bannerTrace("create",homeBanner);ad.loadAd(new AdRequest.Builder().build());
        }else selectBanner(homeBanner);
        mountHome();call.resolve();
    }
    private void mountHome(){
        final BannerSlot slot=homeBanner;
        if(slot==null||currentBanner!=slot||!(sceneOwner==null||"home".equals(sceneMode)))return;
        if(!mountBanner(slot,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.BOTTOM)))return;
        slot.holder.post(()->{
            if(currentBanner!=slot||!slot.state.ownedBy(bannerOwnerEpoch)
                    ||slot.state.phase()!=BannerViewState.Phase.VISIBLE
                    ||!(sceneOwner==null||"home".equals(sceneMode))||!bannerDisplayAllowed())return;
            float density=getContext().getResources().getDisplayMetrics().density;
            JSObject value=new JSObject();value.put("kind","home");value.put("height",Math.ceil(slot.holder.getHeight()/density));notifyListeners("bannerVisible",value);
        });
    }
    @PluginMethod public void beginSceneBanners(PluginCall call){trusted(call,()->{
        bannerOwnerEpoch++;releaseAllBanners();sceneOwner=UUID.randomUUID().toString();sceneSequence=0;sceneMode="none";
        JSObject value=new JSObject();value.put("contract","littles-scene-banner-v1");value.put("owner",sceneOwner);value.put("width",SceneBannerLayout.WIDTH_DP);value.put("height",SceneBannerLayout.HEIGHT_DP);value.put("nativeVersion",BuildConfig.VERSION_CODE);call.resolve(value);
    });}
    @PluginMethod public void setSceneBannerState(PluginCall call){trusted(call,()->{
        String owner=call.getString("owner","");Integer sequence=call.getInt("sequence",0);String mode=call.getString("mode","none");
        if(sceneOwner==null||!sceneOwner.equals(owner)||sequence==null||sequence<=sceneSequence||sequence>1000000000){call.reject("Old advertisement state.");return;}
        if(!mode.matches("^(none|idle|home|lounge|farm)$")){call.reject("Unknown advertisement place.");return;}
        sceneSequence=sequence;sceneMode=mode;sceneTimer.removeCallbacks(expireScene);
        if("none".equals(mode)||"idle".equals(mode)){sceneRenewed=0;hide();call.resolve();return;}
        if(Boolean.TRUE.equals(call.getBoolean("demoOnly",false))&&!BuildConfig.LITTLES_ADS_DEMO){hide();call.reject("Use the acceptance build for private ad tests.");return;}
        if(!bannerDisplayAllowed()){hide();call.reject("Advertising is not ready.");return;}
        if("home".equals(mode)){showHomeBanner(call);return;}
        JSObject rect=call.getObject("rect");FrameLayout root=getActivity().findViewById(android.R.id.content);android.webkit.WebView web=getBridge().getWebView();
        int[] webAt=new int[2],rootAt=new int[2];web.getLocationInWindow(webAt);root.getLocationInWindow(rootAt);
        try{sceneFit=rect==null?null:SceneBannerLayout.fit(web.getWidth(),web.getHeight(),webAt[0]-rootAt[0],webAt[1]-rootAt[1],root.getWidth(),root.getHeight(),getContext().getResources().getDisplayMetrics().density,rect.getDouble("viewportWidth"),rect.getDouble("viewportHeight"),rect.getDouble("x"),rect.getDouble("y"),rect.getDouble("width"),rect.getDouble("height"));}catch(org.json.JSONException invalid){sceneFit=null;}
        if(sceneFit==null){hide();call.reject("The complete advertisement does not fit.");return;}
        sceneRenewed=android.os.SystemClock.elapsedRealtime();sceneTimer.postDelayed(expireScene,1450);
        if(sceneBanner==null)createSceneBanner(call);else{selectBanner(sceneBanner);mountScene();call.resolve();}
    });}
    private void createSceneBanner(PluginCall call){
        String unit=BuildConfig.LITTLES_ADS_DEMO?"ca-app-pub-3940256099942544/6300978111":BuildConfig.LITTLES_BANNER_AD_UNIT;
        if(unit.isEmpty()){hide();call.reject("No advertisement is configured.");return;}
        float density=getContext().getResources().getDisplayMetrics().density;
        LinearLayout holder=new LinearLayout(getContext());holder.setOrientation(LinearLayout.VERTICAL);holder.setGravity(Gravity.CENTER_HORIZONTAL);holder.setPadding(0,Math.round(2*density),0,0);holder.setClickable(false);
        try(java.io.InputStream input=getContext().getAssets().open("scene-frame133.png")){android.graphics.Bitmap bitmap=BitmapFactory.decodeStream(input);if(bitmap==null){call.reject("Advertisement frame unavailable.");return;}BitmapDrawable wood=new BitmapDrawable(getContext().getResources(),bitmap);wood.setGravity(Gravity.FILL);GradientDrawable paper=new GradientDrawable();paper.setColor(Color.rgb(255,248,226));paper.setCornerRadius(3*density);android.graphics.drawable.LayerDrawable background=new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{paper,wood});background.setLayerInset(0,Math.round(17*density),Math.round(18*density),Math.round(17*density),Math.round(18*density));holder.setBackground(background);}catch(java.io.IOException unavailable){call.reject("Advertisement frame unavailable.");return;}
        TextView label=new TextView(getContext());label.setText("Advertisement");label.setTextColor(Color.rgb(255,250,232));label.setTextSize(12);label.setTypeface(Typeface.DEFAULT,Typeface.BOLD);label.setGravity(Gravity.CENTER);label.setSingleLine(true);label.setIncludeFontPadding(false);label.setShadowLayer(density,0,density,Color.rgb(71,43,18));
        if(label.getPaint().getFontMetricsInt(null)>22*density){call.reject("Use the accessible home advertisement.");return;}
        holder.addView(label,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Math.round(21*density)));
        AdView ad=new AdView(getContext());ad.setAdSize(AdSize.BANNER);ad.setAdUnitId(unit);
        LinearLayout.LayoutParams adLayout=new LinearLayout.LayoutParams(Math.round(320*density),Math.round(50*density));adLayout.topMargin=Math.round(2*density);holder.addView(ad,adLayout);
        sceneBanner=new BannerSlot("scene",holder,ad,bannerOwnerEpoch,320,++bannerSerial);
        selectBanner(sceneBanner);listenForBanner(sceneBanner);bannerTrace("create",sceneBanner);ad.loadAd(new AdRequest.Builder().build());
        call.resolve();
    }
    private void mountScene(){
        BannerSlot slot=sceneBanner;
        if(slot==null||currentBanner!=slot||sceneFit==null||!("lounge".equals(sceneMode)||"farm".equals(sceneMode))||android.os.SystemClock.elapsedRealtime()-sceneRenewed>=1400)return;
        FrameLayout.LayoutParams layout=new FrameLayout.LayoutParams(sceneFit.width,sceneFit.height,Gravity.TOP|Gravity.LEFT);layout.leftMargin=sceneFit.left;layout.topMargin=sceneFit.top;
        if(!mountBanner(slot,layout))return;
        JSObject value=new JSObject();value.put("kind","scene");value.put("placement",sceneMode);value.put("height",0);value.put("owner",sceneOwner);notifyListeners("bannerVisible",value);
    }
    @PluginMethod public void privacy(PluginCall call){trusted(call,()->UserMessagingPlatform.showPrivacyOptionsForm(getActivity(),error->{if(consent!=null&&!consent.canRequestAds()){bannerOwnerEpoch++;sceneMode="none";releaseAllBanners();}if(error==null)call.resolve();else call.reject("No advertising privacy choices are required right now.");}));}
    private String rewardUnit(){return BuildConfig.LITTLES_ADS_DEMO?"ca-app-pub-3940256099942544/5354046379":BuildConfig.LITTLES_REWARDED_AD_UNIT;}
    @PluginMethod public void rewardedCapabilities(PluginCall call){trusted(call,()->{
        // First-party installation nonce only. Never read AAID, Android ID or hardware identifiers.
        android.content.SharedPreferences prefs=getContext().getSharedPreferences("littles-ad-rounds",android.content.Context.MODE_PRIVATE);
        String client=prefs.getString("client",null);
        if(client==null){client=UUID.randomUUID().toString();if(!prefs.edit().putString("client",client).commit()){call.reject("Optional adverts are unavailable.");return;}}
        JSObject result=new JSObject();result.put("contract","littles-ad-round-v1");result.put("package","com.meadowmarket.littles");
        result.put("format","opt_in_skippable_rewarded_interstitial_v1");result.put("unit",rewardUnit());
        result.put("client",client);result.put("demo",BuildConfig.LITTLES_ADS_DEMO);result.put("nativeVersion",BuildConfig.VERSION_CODE);
        result.put("diagnostics",BuildConfig.LITTLES_AD_DIAGNOSTICS);
        call.resolve(result);
    });}
    @PluginMethod public void rewardedDiagnostics(PluginCall call){trusted(call,()->{
        if(!BuildConfig.LITTLES_AD_DIAGNOSTICS){call.reject("Ad diagnostics are unavailable.");return;}
        Integer request=call.getInt("request",0);
        if(request==null||request<1||request>1000000||rewardDiagnosticSequence>=1000000){call.reject("Ad diagnostics are unavailable.");return;}
        JSObject value=new JSObject();value.put("contract","littles-ad-timing-v1");value.put("request",request);value.put("sequence",++rewardDiagnosticSequence);
        value.put("generation",rewardTrace==null?0:rewardTrace.generation());value.put("kind",rewardTrace==null?"none":rewardTrace.kind());
        JSArray events=new JSArray();
        if(rewardTrace!=null){long[] times=rewardTrace.times();for(int i=0;i<times.length;i++)if(times[i]>=0){JSObject event=new JSObject();event.put("code",AdLifecycle.CODES[i]);event.put("ms",times[i]);events.put(event);}value.put("sampledMs",rewardTrace.sampledMs());value.put("terminal",rewardTrace.terminal());}
        else{value.put("sampledMs",0);value.put("terminal",false);}
        value.put("events",events);call.resolve(value);
    });}
    private void finishReward(int token,boolean unavailable){
        if(token!=rewardGeneration||rewardCall==null)return;
        if(rewardTrace!=null)rewardTrace.mark(unavailable?AdLifecycle.UNAVAILABLE:AdLifecycle.DISMISSED);
        PluginCall pending=rewardCall;JSObject result=new JSObject();result.put("closed",true);result.put("earned",rewardEarned);result.put("unavailable",unavailable);
        if(rewardTrace!=null){result.put("diagnosticGeneration",rewardTrace.generation());result.put("diagnosticKind",rewardTrace.kind());}
        rewardGeneration++;rewardCall=null;rewardAd=null;rewardShowing=false;rewardEarned=false;rewardTimer.removeCallbacksAndMessages(null);
        pending.resolve(result);
    }
    @PluginMethod public void showRewarded(PluginCall call){trusted(call,()->{
        String challenge=call.getString("challenge","");
        if(!challenge.matches("^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$")){call.reject("Optional advert is not ready.");return;}
        showRewardedUnit(call,rewardUnit(),challenge);
    });}
    @PluginMethod public void showDiagnosticRewarded(PluginCall call){trusted(call,()->{
        if(!BuildConfig.LITTLES_AD_DIAGNOSTICS){call.reject("Ad diagnostics are unavailable.");return;}
        // Official fixed sample only. No prepare, challenge, custom SSV data, claim or game credit.
        showRewardedUnit(call,"ca-app-pub-3940256099942544/5354046379",null);
    });}
    private void showRewardedUnit(PluginCall call,String unit,String challenge){
        if(rewardCall!=null||consent==null||!consent.canRequestAds()||!unit.matches("^ca-app-pub-[0-9]+/[0-9]+$")||!getActivity().hasWindowFocus()){
            call.reject("Optional adverts are unavailable.");return;
        }
        hide();final int token=++rewardGeneration;rewardCall=call;rewardEarned=false;rewardShowing=false;
        rewardTrace=BuildConfig.LITTLES_AD_DIAGNOSTICS?new AdLifecycle(android.os.SystemClock::elapsedRealtime,token,challenge==null?AdLifecycle.DEMO:AdLifecycle.PUBLISHER):null;
        rewardTimer.postDelayed(()->{if(token==rewardGeneration&&!rewardShowing)finishReward(token,true);},30000);
        try{RewardedInterstitialAd.load(getContext(),unit,new AdRequest.Builder().build(),new RewardedInterstitialAdLoadCallback(){
            @Override public void onAdFailedToLoad(LoadAdError error){finishReward(token,true);}
            @Override public void onAdLoaded(RewardedInterstitialAd ad){
                if(token!=rewardGeneration||rewardCall==null)return;
                if(getActivity()==null||getActivity().isFinishing()||getActivity().isDestroyed()||!getActivity().hasWindowFocus()){
                    finishReward(token,true);return;
                }
                rewardAd=ad;
                // Only the opaque, server-created challenge is shared with Google; no account/name/email.
                if(challenge!=null)ad.setServerSideVerificationOptions(new ServerSideVerificationOptions.Builder().setCustomData(challenge).build());
                ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                    @Override public void onAdShowedFullScreenContent(){if(token==rewardGeneration&&rewardCall!=null){if(rewardTrace!=null)rewardTrace.mark(AdLifecycle.SHOWN);rewardShowing=true;rewardTimer.removeCallbacksAndMessages(null);}}
                    @Override public void onAdImpression(){if(token==rewardGeneration&&rewardCall!=null&&rewardTrace!=null)rewardTrace.mark(AdLifecycle.IMPRESSION);}
                    @Override public void onAdFailedToShowFullScreenContent(AdError error){finishReward(token,true);}
                    @Override public void onAdDismissedFullScreenContent(){finishReward(token,false);}
                });
                // The game calls this only after its explicit opt-in intro; never from a transition timer.
                rewardShowing=true;rewardTimer.removeCallbacksAndMessages(null);
                try{ad.show(getActivity(),reward->{if(token==rewardGeneration&&rewardCall!=null){if(rewardTrace!=null)rewardTrace.mark(AdLifecycle.EARNED);rewardEarned=true;}});}
                catch(RuntimeException error){finishReward(token,true);}
            }
        });}catch(RuntimeException error){finishReward(token,true);}
    }
    @PluginMethod public void cancelRewardedLoad(PluginCall call){trusted(call,()->{
        boolean cancelled=rewardCall!=null&&!rewardShowing;
        if(cancelled){if(rewardTrace!=null)rewardTrace.mark(AdLifecycle.LOAD_CANCELLED);finishReward(rewardGeneration,false);}
        JSObject result=new JSObject();result.put("cancelled",cancelled);call.resolve(result);
    });}
    @Override protected void handleOnPause(){sceneMode="none";hide();}
    @Override protected void handleOnDestroy(){bannerOwnerEpoch++;sceneOwner=null;sceneMode="none";sceneTimer.removeCallbacksAndMessages(null);getBridge().getWebView().removeOnLayoutChangeListener(resize);releaseAllBanners();if(rewardTrace!=null)rewardTrace.mark(AdLifecycle.DESTROYED);rewardGeneration++;rewardCall=null;rewardAd=null;rewardTimer.removeCallbacksAndMessages(null);}
}
