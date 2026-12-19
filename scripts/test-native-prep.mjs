import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const base=process.cwd(),tmp=await fs.mkdtemp(path.join(os.tmpdir(),'vinyl-a2-native-'));
try{
 for(const d of ['android/app/src/main/res/xml','native'])await fs.mkdir(path.join(tmp,d),{recursive:true});
 await fs.copyFile('native/VinylAndroid.java',path.join(tmp,'native/VinylAndroid.java'));
 await fs.copyFile('icon-192.png',path.join(tmp,'icon-192.png'));
 const manifest=path.join(tmp,'android/app/src/main/AndroidManifest.xml'),gradle=path.join(tmp,'android/app/build.gradle');
 await fs.writeFile(manifest,'<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:icon="@mipmap/ic_launcher"><activity android:name=".MainActivity" android:exported="true"></activity></application></manifest>');
 await fs.writeFile(gradle,'android {\n defaultConfig { versionCode 1\n versionName "1.0" }\n}\ndependencies {\n implementation project(":capacitor-android")\n}');
 await fs.writeFile(path.join(tmp,'android/app/src/main/res/xml/file_paths.xml'),'<paths></paths>');
 for(let i=0;i<2;i++)execFileSync(process.execPath,[path.join(base,'scripts/prepare-native.mjs')],{cwd:tmp});
 const xml=await fs.readFile(manifest,'utf8'),g=await fs.readFile(gradle,'utf8');
 assert.equal((xml.match(/screenOrientation="portrait"/g)||[]).length,1);
 assert.equal((xml.match(/android.permission.CAMERA/g)||[]).length,1);
 assert.equal((g.match(/com.google.mlkit:text-recognition:16.0.1/g)||[]).length,1);
 assert.match(g,/versionCode 2/);assert.match(g,/versionName "0.2.0"/);
 const java=await fs.readFile(path.join(tmp,'android/app/src/main/java/fr/franckmillet/vinylotheque/test/MainActivity.java'),'utf8');
 assert.match(java,/onResume/);assert.match(java,/SCREEN_ORIENTATION_PORTRAIT/);
 console.log('PASS : préparation Android répétable, portrait, dépendance ML Kit, versionCode 2 (gabarit simulé).');
}finally{await fs.rm(tmp,{recursive:true,force:true});}
