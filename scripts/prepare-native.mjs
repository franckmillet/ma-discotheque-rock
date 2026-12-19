import fs from 'node:fs/promises';
import path from 'node:path';
const base='android/app/src/main';
const pkg=path.join(base,'java/fr/franckmillet/vinylotheque/test');
await fs.mkdir(pkg,{recursive:true});
await fs.copyFile('native/VinylAndroid.java',path.join(pkg,'VinylAndroid.java'));
await fs.writeFile(path.join(pkg,'MainActivity.java'),
`package fr.franckmillet.vinylotheque.test;
import android.os.Bundle;
import android.webkit.WebView;
import android.content.pm.ApplicationInfo;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState) {
  if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
  registerPlugin(VinylAndroid.class);
  super.onCreate(savedInstanceState);
 }
}
`);
const manifest=path.join(base,'AndroidManifest.xml');
let xml=await fs.readFile(manifest,'utf8');
for(const permission of ['CAMERA','RECORD_AUDIO']) if(!xml.includes('android.permission.'+permission))
 xml=xml.replace('</manifest>', '    <uses-permission android:name="android.permission.'+permission+'" />\n</manifest>');
await fs.writeFile(manifest,xml);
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
