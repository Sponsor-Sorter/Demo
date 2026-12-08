package com.meadowmarket.littles;

/** A full, unscaled 320x50 Google banner inside its labelled wooden frame. */
final class SceneBannerLayout {
    static final int WIDTH_DP=360, HEIGHT_DP=100;
    final int left,top,width,height;
    private SceneBannerLayout(int left,int top,int width,int height){this.left=left;this.top=top;this.width=width;this.height=height;}
    static SceneBannerLayout fit(int webWidth,int webHeight,int webLeft,int webTop,int rootWidth,int rootHeight,float density,double viewportWidth,double viewportHeight,double x,double y,double width,double height){
        double[] values={density,viewportWidth,viewportHeight,x,y,width,height};
        for(double value:values)if(!Double.isFinite(value))return null;
        if(density<=0||viewportWidth<240||viewportHeight<200||viewportWidth>8192||viewportHeight>8192||webWidth<=0||webHeight<=0||x<0||y<0)return null;
        double sx=webWidth/viewportWidth,sy=webHeight/viewportHeight;
        if(Math.abs(sx/sy-1)>.025)return null;
        int w=Math.round(WIDTH_DP*density),h=Math.round(HEIGHT_DP*density),l=(int)Math.round(x*sx),t=(int)Math.round(y*sy);
        if(Math.abs(width*sx-w)>2*density||Math.abs(height*sy-h)>2*density||l<0||t<0||l+w>webWidth||t+h>webHeight)return null;
        l+=webLeft;t+=webTop;
        if(l<0||t<0||l+w>rootWidth||t+h>rootHeight)return null;
        return new SceneBannerLayout(l,t,w,h);
    }
}
