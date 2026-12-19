import fs from 'node:fs/promises';
import path from 'node:path';
const base='android/app/src/main';
const pkg=path.join(base,'java/fr/franckmillet/vinylotheque/test');
await fs.mkdir(pkg,{recursive:true});
await fs.copyFile('native/VinylAndroid.java',path.join(pkg,'VinylAndroid.java'));
await fs.writeFile(path.join(pkg,'MainActivity.java'),
`package fr.franckmillet.vinylotheque.test;
import android.os.Bundle;
import android.content.pm.ActivityInfo;
import android.webkit.WebView;
import android.content.pm.ApplicationInfo;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState) {
  if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
  registerPlugin(VinylAndroid.class);
  super.onCreate(savedInstanceState);
  setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
 }
 @Override public void onResume() { super.onResume(); setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT); }
}
`);
const manifest=path.join(base,'AndroidManifest.xml');
let xml=await fs.readFile(manifest,'utf8');
for(const permission of ['CAMERA','RECORD_AUDIO']) if(!xml.includes('android.permission.'+permission))
 xml=xml.replace('</manifest>', '    <uses-permission android:name="android.permission.'+permission+'" />\n</manifest>');
xml=xml.replace(/<activity\b[^>]*android:name="\.MainActivity"[^>]*>/,tag=>tag.includes('android:screenOrientation=')?tag.replace(/android:screenOrientation="[^"]+"/,'android:screenOrientation="portrait"'):tag.slice(0,-1)+' android:screenOrientation="portrait">');
if(!xml.includes('android:screenOrientation="portrait"'))throw Error('Activité principale introuvable');
await fs.writeFile(manifest,xml);
const gradle='android/app/build.gradle';let g=await fs.readFile(gradle,'utf8');
if(!g.includes('com.google.mlkit:text-recognition'))g=g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'com.google.mlkit:text-recognition:16.0.1'");
if(!g.includes('com.google.mlkit:text-recognition'))throw Error('Dépendances Gradle introuvables');
g=g.replace(/versionCode\s+\d+/, 'versionCode 2').replace(/versionName\s+"[^"]+"/,'versionName "0.2.0"');
await fs.writeFile(gradle,g);
const paths=path.join(base,'res/xml/file_paths.xml');
let filePaths=await fs.readFile(paths,'utf8');
if(!filePaths.includes('vinyl-share/'))filePaths=filePaths.replace('</paths>','    <cache-path name="vinyl_share" path="vinyl-share/" />\n</paths>');
await fs.writeFile(paths,filePaths);
console.log('Adaptations Android copiées.');
const drawable=path.join(base,'res/drawable');
await fs.mkdir(drawable,{recursive:true});
await fs.copyFile('icon-192.png',path.join(drawable,'vinyl_launcher.png'));
xml=xml.replace(/android:(icon|roundIcon)="[^"]+"/g,'android:$1="@drawable/vinyl_launcher"');
await fs.writeFile(manifest,xml);
