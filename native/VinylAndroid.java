package fr.franckmillet.vinylotheque.test;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.database.Cursor;
import android.provider.OpenableColumns;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.UUID;

@CapacitorPlugin(name = "VinylAndroid")
public class VinylAndroid extends Plugin {
    private String name(PluginCall call) {
        String n = call.getString("name", "Vinylotheque.json");
        return n.replace('/', '_').replace((char)92, '_').replaceAll("\\p{Cntrl}", "_").replace("..", "_");
    }
    private String mime(PluginCall call) {
        return call.getString("mime", "application/octet-stream");
    }
    private byte[] bytes(PluginCall call) {
        String encoded = call.getString("base64");
        if (encoded == null) throw new IllegalArgumentException("Fichier absent");
        return Base64.decode(encoded, Base64.DEFAULT);
    }
    private TextRecognizer textRecognizer;
    @PluginMethod
    public void recognizeText(PluginCall call) {
        try {
            byte[] content = bytes(call);
            Bitmap bitmap = BitmapFactory.decodeByteArray(content, 0, content.length);
            if (bitmap == null) { call.reject("Image illisible"); return; }
            if (textRecognizer == null) textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
            textRecognizer.process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener(result -> {
                    JSObject response = new JSObject();
                    response.put("text", result.getText());
                    double total = 0; int count = 0;
                    for (Text.TextBlock block : result.getTextBlocks()) {
                        for (Text.Line line : block.getLines()) {
                            float confidence = line.getConfidence();
                            if (confidence > 0) { total += confidence; count++; }
                        }
                    }
                    response.put("confidence", count > 0 ? total * 100.0 / count : 0);
                    response.put("engine", "ML Kit");
                    call.resolve(response);
                    bitmap.recycle();
                })
                .addOnFailureListener(error -> { bitmap.recycle(); call.reject("Lecture ML Kit impossible", error); });
        } catch (Exception e) { call.reject("Analyse de l’image impossible", e); }
    }
    @PluginMethod
    public void quit(PluginCall call) {
        getActivity().runOnUiThread(() -> { call.resolve(); getActivity().finishAndRemoveTask(); });
    }
    @PluginMethod
    public void shareAPK(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*"); // Some Android providers return .apk as generic binary.
            startActivityForResult(call, intent, "apkSelected");
        } catch (Exception e) { call.reject("Sélecteur de fichiers indisponible", e); }
    }
    @ActivityCallback
    private void apkSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject response = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            response.put("cancelled", true); call.resolve(response); return;
        }
        Uri uri = result.getData().getData();
        if (uri == null) { call.reject("Fichier absent"); return; }
        try {
            String filename = "";
            try (Cursor cursor = getContext().getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) filename = cursor.getString(0);
            }
            if (filename == null || !filename.toLowerCase(java.util.Locale.ROOT).endsWith(".apk")) {
                call.reject("Sélectionne un fichier APK"); return;
            }
            Intent send = new Intent(Intent.ACTION_SEND).setType("application/vnd.android.package-archive");
            send.putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(android.content.ClipData.newRawUri("APK", uri));
            getActivity().runOnUiThread(() -> {
                try { getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                    getActivity().startActivity(Intent.createChooser(send, "Partager l’application"));
                    response.put("cancelled", false); call.resolve(response);
                } catch (Exception e) { call.reject("Partage APK impossible", e); }
            });
        } catch (Exception e) { call.reject("Lecture du fichier APK impossible", e); }
    }
    @PluginMethod
    public void saveFile(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(mime(call));
            intent.putExtra(Intent.EXTRA_TITLE, name(call));
            startActivityForResult(call, intent, "savedFile");
        } catch (Exception e) { call.reject("Sélecteur de fichiers indisponible", e); }
    }
    @ActivityCallback
    private void savedFile(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject ret = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            ret.put("cancelled", true); call.resolve(ret); return;
        }
        Uri uri = result.getData().getData();
        if (uri == null) { call.reject("Destination absente"); return; }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) throw new IllegalStateException("Écriture impossible");
            out.write(bytes(call)); out.flush();
        } catch (Exception e) { call.reject("Écriture du fichier impossible", e); return; }
        ret.put("cancelled", false); call.resolve(ret);
    }
    @PluginMethod
    public void shareFile(PluginCall call) {
        try {
            File dir = new File(getContext().getCacheDir(), "vinyl-share/" + UUID.randomUUID());
            if (!dir.mkdirs()) throw new IllegalStateException("Dossier temporaire impossible");
            File file = new File(dir, name(call));
            try (FileOutputStream out = new FileOutputStream(file)) {out.write(bytes(call));}
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName()+".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND).setType(mime(call));
            send.putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(android.content.ClipData.newRawUri("Vinylothèque", uri));
            getActivity().runOnUiThread(() -> {
                try { getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT); getActivity().startActivity(Intent.createChooser(send, "Partager"));call.resolve(); }
                catch (Exception e) {call.reject("Partage impossible", e);}
            });
        } catch (Exception e) {call.reject("Préparation du partage impossible", e);}
    }
    @PluginMethod
    public void shareText(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getActivity().runOnUiThread(() -> {
            try {getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT); getActivity().startActivity(Intent.createChooser(send, "Partager"));call.resolve();}
            catch (Exception e){call.reject("Partage impossible", e);}
        });
    }
    @PluginMethod
    public void openWeb(PluginCall call) {
        String url = call.getString("url", "");
        Uri uri = Uri.parse(url);
        if (!"https".equals(uri.getScheme()) && !"http".equals(uri.getScheme())) {call.reject("Adresse non autorisée");return;}
        getActivity().runOnUiThread(() -> {
            try {getActivity().startActivity(new Intent(Intent.ACTION_VIEW, uri));call.resolve();}
            catch (Exception e) {call.reject("Navigateur indisponible", e);}
        });
    }
}
