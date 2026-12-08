package com.meadowmarket.littles;
import static org.junit.Assert.*;
import org.junit.Test;
public class SceneBannerLayoutTest {
 @Test public void fullBannerAndAttributionStayInsideActualWebView(){
  SceneBannerLayout fit=SceneBannerLayout.fit(2988,1440,0,0,3088,1440,3.75f,796.8,384,220,65,360,100);
  assertNotNull(fit);assertEquals(1350,fit.width);assertEquals(375,fit.height);assertTrue(fit.left+fit.width<=2988);
 }
 @Test public void croppedZoomedInvalidAndRotatingGeometryCannotShow(){
  assertNull(SceneBannerLayout.fit(1080,2400,0,0,1080,2400,3,360,800,10,80,360,100));
  assertNull(SceneBannerLayout.fit(2988,1440,0,0,3088,1440,3.75f,796.8,384,-1,80,360,100));
  assertNull(SceneBannerLayout.fit(2988,1440,0,0,3088,1440,3.75f,796.8,800,220,80,360,100));
  assertNull(SceneBannerLayout.fit(2988,1440,0,0,3088,1440,3.75f,796.8,384,220,80,320,50));
 }
}
