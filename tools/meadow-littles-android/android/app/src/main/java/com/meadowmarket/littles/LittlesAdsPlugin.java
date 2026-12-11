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

/** One labelled home-screen banner, with child-directed requests and no AD_ID permission. */
@CapacitorPlugin(name="LittlesAds")
public class LittlesAdsPlugin extends LittlesPlayPlugin {
    private ConsentInformation consent;
    private boolean adsInitialized=false;
    private LinearLayout panel;
    private AdView banner;
    private int generation=0;
    private String sceneOwner=null,sceneMode="legacy",bannerKind="";
    private int sceneSequence=0;
    private boolean bannerLoaded=false;
    private long sceneRenewed=0;
    private SceneBannerLayout sceneFit;
    private final Handler sceneTimer=new Handler(Looper.getMainLooper());
    private final Runnable expireScene=()->{if(android.os.SystemClock.elapsedRealtime()-sceneRenewed>=1400)detachBanner();};
    private int rewardGeneration=0;
    private PluginCall rewardCall;
    private RewardedInterstitialAd rewardAd;
    private boolean rewardShowing=false,rewardEarned=false;
    private AdLifecycle rewardTrace;
    private int rewardDiagnosticSequence=0;
    private final Handler rewardTimer=new Handler(Looper.getMainLooper());
    private final View.OnLayoutChangeListener resize=(view,left,top,right,bottom,oldLeft,oldTop,oldRight,oldBottom)->{
        if(panel!=null && (right-left!=oldRight-oldLeft||bottom-top!=oldBottom-oldTop))hide();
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
        JSObject value=new JSObject();value.put("canRequestAds",allowed);
        value.put("privacyOptionsRequired",consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
        value.put("consentErrorStage",error==null?"none":stage);
        value.put("consentErrorCode",error==null?0:error.getErrorCode());
        if(allowed&&!adsInitialized){MobileAds.initialize(getContext(),status->{});adsInitialized=true;}
        call.resolve(value);
    }
    private void detachBanner(){if(panel!=null&&panel.getParent() instanceof ViewGroup){((ViewGroup)panel.getParent()).removeView(panel);JSObject value=new JSObject();value.put("kind",bannerKind);notifyListeners("bannerHidden",value);}}
    private void hide(){
        final LinearLayout oldPanel=panel;
        final AdView oldBanner=banner;
        final String oldKind=bannerKind;
        sceneTimer.removeCallbacks(expireScene);
        generation++;
        bannerLoaded=false;
        panel=null;
        banner=null;
        bannerKind="";
        // Invalidate old callbacks and detach the native view before releasing SDK graphics.
        if(oldBanner!=null){
            oldBanner.setAdListener(null);
            if(oldBanner.getParent() instanceof ViewGroup)
                ((ViewGroup)oldBanner.getParent()).removeView(oldBanner);
        }
        if(oldPanel!=null&&oldPanel.getParent() instanceof ViewGroup)
            ((ViewGroup)oldPanel.getParent()).removeView(oldPanel);
        if(oldBanner!=null)oldBanner.destroy();
        if(oldPanel!=null){
            JSObject value=new JSObject();value.put("kind",oldKind);
            notifyListeners("bannerHidden",value);
        }
    }
    private void bannerFailed(){hide();notifyListeners("bannerUnavailable",new JSObject());}
    @PluginMethod public void hideBanner(PluginCall call){trusted(call,()->{hide();call.resolve();});}
    @PluginMethod public void showBanner(PluginCall call){trusted(call,()->{
        if(sceneOwner!=null){call.reject("Use the current banner contract.");return;}
        showHomeBanner(call);
    });}
    private void showHomeBanner(PluginCall call){
        if(panel!=null&&"home".equals(bannerKind)){mountHome();call.resolve();return;}
        if(panel!=null)hide();
        if(Boolean.TRUE.equals(call.getBoolean("demoOnly",false))&&!BuildConfig.LITTLES_ADS_DEMO){call.reject("Use the acceptance build for private ad tests.");return;}
        if(consent==null||!consent.canRequestAds()){call.reject("Advertising is not ready.");return;}
        String unit=BuildConfig.LITTLES_ADS_DEMO?"ca-app-pub-3940256099942544/9214589741":BuildConfig.LITTLES_BANNER_AD_UNIT;
        if(unit.isEmpty()){call.reject("No advertisement is configured.");return;}
        int token=++generation;float density=getContext().getResources().getDisplayMetrics().density;
        FrameLayout root=getActivity().findViewById(android.R.id.content);
        TextView label=new TextView(getContext());label.setText("Advertisement");label.setTextColor(Color.rgb(92,105,90));label.setTextSize(12);label.setTypeface(Typeface.DEFAULT,Typeface.BOLD);label.setGravity(Gravity.CENTER);label.setSingleLine(true);
        label.measure(View.MeasureSpec.UNSPECIFIED,View.MeasureSpec.UNSPECIFIED);
        BannerLayout fit=BannerLayout.fit(Math.min(root.getWidth(),getBridge().getWebView().getWidth()),density,label.getMeasuredWidth());
        if(fit==null){call.reject("Not enough room for an advertisement.");return;}
        AdSize size=AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(getContext(),fit.adWidthDp);
        LinearLayout holder=new LinearLayout(getContext());holder.setOrientation(LinearLayout.VERTICAL);holder.setGravity(Gravity.CENTER);
        GradientDrawable surface=new GradientDrawable();surface.setColor(Color.rgb(250,248,242));surface.setStroke(Math.max(1,(int)density),Color.rgb(214,222,208));
        surface.setCornerRadii(new float[]{16*density,16*density,16*density,16*density,0,0,0,0});holder.setBackground(surface);holder.setElevation(6*density);
        holder.setPadding((int)(BannerLayout.HORIZONTAL_INSET_DP*density),(int)(8*density),(int)(BannerLayout.HORIZONTAL_INSET_DP*density),(int)(8*density));
        LinearLayout row=new LinearLayout(getContext());row.setOrientation(fit.inlineLabel?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);row.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams labelLayout=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,ViewGroup.LayoutParams.WRAP_CONTENT);
        if(fit.inlineLabel)labelLayout.setMarginEnd((int)(BannerLayout.LABEL_GAP_DP*density));else labelLayout.bottomMargin=(int)(6*density);
        row.addView(label,labelLayout);
        AdView ad=new AdView(getContext());ad.setAdSize(size);ad.setAdUnitId(unit);row.addView(ad);holder.addView(row);
        panel=holder;banner=ad;bannerKind="home";bannerLoaded=false;
        ad.setAdListener(new AdListener(){
            @Override public void onAdLoaded(){if(token!=generation||panel!=holder)return;bannerLoaded=true;mountHome();}
            @Override public void onAdFailedToLoad(LoadAdError error){if(token==generation)bannerFailed();}
        });
        ad.loadAd(new AdRequest.Builder().build());call.resolve();
    }
    private void mountHome(){
        if(panel==null||!bannerLoaded||!(sceneOwner==null||"home".equals(sceneMode))||!getActivity().hasWindowFocus())return;
        LinearLayout holder=panel;int token=generation;float density=getContext().getResources().getDisplayMetrics().density;
        FrameLayout root=getActivity().findViewById(android.R.id.content);
        if(holder.getParent()==null)root.addView(holder,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.BOTTOM));
        holder.post(()->{if(token!=generation||panel!=holder||!(sceneOwner==null||"home".equals(sceneMode)))return;JSObject value=new JSObject();value.put("kind","home");value.put("height",Math.ceil(holder.getHeight()/density));notifyListeners("bannerVisible",value);});
    }
    @PluginMethod public void beginSceneBanners(PluginCall call){trusted(call,()->{
        hide();sceneOwner=UUID.randomUUID().toString();sceneSequence=0;sceneMode="none";
        JSObject value=new JSObject();value.put("contract","littles-scene-banner-v1");value.put("owner",sceneOwner);value.put("width",SceneBannerLayout.WIDTH_DP);value.put("height",SceneBannerLayout.HEIGHT_DP);value.put("nativeVersion",BuildConfig.VERSION_CODE);call.resolve(value);
    });}
    @PluginMethod public void setSceneBannerState(PluginCall call){trusted(call,()->{
        String owner=call.getString("owner","");Integer sequence=call.getInt("sequence",0);String mode=call.getString("mode","none");
        if(sceneOwner==null||!sceneOwner.equals(owner)||sequence==null||sequence<=sceneSequence||sequence>1000000000){call.reject("Old advertisement state.");return;}
        if(!mode.matches("^(none|idle|home|lounge|farm)$")){call.reject("Unknown advertisement place.");return;}
        sceneSequence=sequence;sceneMode=mode;sceneTimer.removeCallbacks(expireScene);
        if("none".equals(mode)){hide();call.resolve();return;}
        if("idle".equals(mode)){sceneRenewed=0;detachBanner();call.resolve();return;}
        if(Boolean.TRUE.equals(call.getBoolean("demoOnly",false))&&!BuildConfig.LITTLES_ADS_DEMO){hide();call.reject("Use the acceptance build for private ad tests.");return;}
        if(consent==null||!consent.canRequestAds()||!getActivity().hasWindowFocus()){hide();call.reject("Advertising is not ready.");return;}
        if("home".equals(mode)){showHomeBanner(call);return;}
        JSObject rect=call.getObject("rect");FrameLayout root=getActivity().findViewById(android.R.id.content);android.webkit.WebView web=getBridge().getWebView();
        int[] webAt=new int[2],rootAt=new int[2];web.getLocationInWindow(webAt);root.getLocationInWindow(rootAt);
        try{sceneFit=rect==null?null:SceneBannerLayout.fit(web.getWidth(),web.getHeight(),webAt[0]-rootAt[0],webAt[1]-rootAt[1],root.getWidth(),root.getHeight(),getContext().getResources().getDisplayMetrics().density,rect.getDouble("viewportWidth"),rect.getDouble("viewportHeight"),rect.getDouble("x"),rect.getDouble("y"),rect.getDouble("width"),rect.getDouble("height"));}catch(org.json.JSONException invalid){sceneFit=null;}
        if(sceneFit==null){detachBanner();call.reject("The complete advertisement does not fit.");return;}
        sceneRenewed=android.os.SystemClock.elapsedRealtime();sceneTimer.postDelayed(expireScene,1450);
        if(panel!=null&&"scene".equals(bannerKind)){mountScene();call.resolve();return;}
        hide();sceneRenewed=android.os.SystemClock.elapsedRealtime();sceneTimer.postDelayed(expireScene,1450);createSceneBanner(call);
    });}
    private void createSceneBanner(PluginCall call){
        String unit=BuildConfig.LITTLES_ADS_DEMO?"ca-app-pub-3940256099942544/6300978111":BuildConfig.LITTLES_BANNER_AD_UNIT;
        if(unit.isEmpty()){call.reject("No advertisement is configured.");return;}
        float density=getContext().getResources().getDisplayMetrics().density;int token=++generation;
        LinearLayout holder=new LinearLayout(getContext());holder.setOrientation(LinearLayout.VERTICAL);holder.setGravity(Gravity.CENTER_HORIZONTAL);holder.setPadding(0,Math.round(2*density),0,0);holder.setClickable(false);
        try(java.io.InputStream input=getContext().getAssets().open("scene-frame133.png")){android.graphics.Bitmap bitmap=BitmapFactory.decodeStream(input);if(bitmap==null){call.reject("Advertisement frame unavailable.");return;}BitmapDrawable wood=new BitmapDrawable(getContext().getResources(),bitmap);wood.setGravity(Gravity.FILL);GradientDrawable paper=new GradientDrawable();paper.setColor(Color.rgb(255,248,226));paper.setCornerRadius(3*density);android.graphics.drawable.LayerDrawable background=new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{paper,wood});background.setLayerInset(0,Math.round(17*density),Math.round(18*density),Math.round(17*density),Math.round(18*density));holder.setBackground(background);}catch(java.io.IOException unavailable){call.reject("Advertisement frame unavailable.");return;}
        TextView label=new TextView(getContext());label.setText("Advertisement");label.setTextColor(Color.rgb(255,250,232));label.setTextSize(12);label.setTypeface(Typeface.DEFAULT,Typeface.BOLD);label.setGravity(Gravity.CENTER);label.setSingleLine(true);label.setIncludeFontPadding(false);label.setShadowLayer(density,0,density,Color.rgb(71,43,18));
        if(label.getPaint().getFontMetricsInt(null)>22*density){call.reject("Use the accessible home advertisement.");return;}
        holder.addView(label,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Math.round(21*density)));
        AdView ad=new AdView(getContext());ad.setAdSize(AdSize.BANNER);ad.setAdUnitId(unit);
        LinearLayout.LayoutParams adLayout=new LinearLayout.LayoutParams(Math.round(320*density),Math.round(50*density));adLayout.topMargin=Math.round(2*density);holder.addView(ad,adLayout);
        panel=holder;banner=ad;bannerKind="scene";bannerLoaded=false;
        ad.setAdListener(new AdListener(){@Override public void onAdLoaded(){if(token!=generation||panel!=holder)return;bannerLoaded=true;mountScene();}@Override public void onAdFailedToLoad(LoadAdError error){if(token==generation)bannerFailed();}});
        ad.loadAd(new AdRequest.Builder().build());call.resolve();
    }
    private void mountScene(){
        if(panel==null||!bannerLoaded||sceneFit==null||!("lounge".equals(sceneMode)||"farm".equals(sceneMode))||android.os.SystemClock.elapsedRealtime()-sceneRenewed>=1400||!getActivity().hasWindowFocus())return;
        FrameLayout root=getActivity().findViewById(android.R.id.content);FrameLayout.LayoutParams layout=new FrameLayout.LayoutParams(sceneFit.width,sceneFit.height,Gravity.TOP|Gravity.LEFT);layout.leftMargin=sceneFit.left;layout.topMargin=sceneFit.top;
        if(panel.getParent()==null)root.addView(panel,layout);else{FrameLayout.LayoutParams old=(FrameLayout.LayoutParams)panel.getLayoutParams();if(old.leftMargin!=layout.leftMargin||old.topMargin!=layout.topMargin||old.width!=layout.width||old.height!=layout.height)panel.setLayoutParams(layout);}
        JSObject value=new JSObject();value.put("kind","scene");value.put("placement",sceneMode);value.put("height",0);value.put("owner",sceneOwner);notifyListeners("bannerVisible",value);
    }
    @PluginMethod public void privacy(PluginCall call){trusted(call,()->UserMessagingPlatform.showPrivacyOptionsForm(getActivity(),error->{if(error==null)call.resolve();else call.reject("No advertising privacy choices are required right now.");}));}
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
    @Override protected void handleOnDestroy(){sceneOwner=null;sceneTimer.removeCallbacksAndMessages(null);getBridge().getWebView().removeOnLayoutChangeListener(resize);hide();if(rewardTrace!=null)rewardTrace.mark(AdLifecycle.DESTROYED);rewardGeneration++;rewardCall=null;rewardAd=null;rewardTimer.removeCallbacksAndMessages(null);}
}
