package com.linaw.watertrial;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Bundle;
import android.util.Log;
import android.widget.TextView;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeler;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.io.PrintWriter;
import java.security.MessageDigest;
import java.util.List;
import java.util.Locale;

/** Labels every bundled photo once and writes files/android.csv. Finished when the screen says DONE. */
public class MainActivity extends Activity {
    private static final String TAG = "WaterTrial";
    private TextView status;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        status = new TextView(this);
        status.setTextSize(20);
        status.setPadding(48, 200, 48, 48);
        setContentView(status);
        if (state == null) new Thread(this::run).start();
    }

    private void show(String text) {
        Log.i(TAG, text);
        runOnUiThread(() -> status.setText(text));
    }

    private void run() {
        File output = new File(getFilesDir(), "android.csv");
        File partial = new File(getFilesDir(), "android.csv.part");
        output.delete();
        ImageLabelerOptions options =
            new ImageLabelerOptions.Builder().setConfidenceThreshold(0.1f).build();
        int count = 0;
        try (ImageLabeler labeler = ImageLabeling.getClient(options);
             PrintWriter csv = new PrintWriter(partial, "UTF-8")) {
            csv.print("file,label,confidence,precise,ms,sha256\n");
            for (String name : getAssets().list("")) {
                if (!name.endsWith(".jpg")) continue;
                byte[] bytes = readAsset(name);
                String sha256 = sha256(bytes);
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                long start = System.nanoTime();
                List<ImageLabel> labels = Tasks.await(labeler.process(InputImage.fromBitmap(bitmap, 0)));
                long ms = (System.nanoTime() - start) / 1_000_000;
                // Always one row, so "no labels" differs from "not run".
                if (labels.isEmpty()) csv.print(name + ",,0,0," + ms + "," + sha256 + "\n");
                for (ImageLabel label : labels) {
                    csv.print(String.format(Locale.ROOT, "%s,%s,%.4f,0,%d,%s\n",
                        name, label.getText().replace(',', ' '), label.getConfidence(), ms, sha256));
                }
                bitmap.recycle();
                count++;
                show("Labelled " + count);
            }
            if (csv.checkError()) throw new IllegalStateException("Could not write the results");
        } catch (Exception error) {
            Log.e(TAG, "Failed", error);
            show("FAILED: " + error);
            return;
        }
        if (!partial.renameTo(output)) {
            show("FAILED: could not save the results");
            return;
        }
        show("DONE: " + count + " images");
    }

    private byte[] readAsset(String name) throws Exception {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            for (int n; (n = in.read(buffer)) != -1; ) out.write(buffer, 0, n);
            return out.toByteArray();
        }
    }

    /** So score.py can show that these are the exact images prepare.py made. */
    private static String sha256(byte[] bytes) throws Exception {
        StringBuilder hex = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(bytes)) {
            hex.append(String.format(Locale.ROOT, "%02x", b));
        }
        return hex.toString();
    }
}
