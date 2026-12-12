package tech.vetorial.drive;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.MimeTypeMap;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Pattern;

/** Parte nativa do Drive: baixa arquivos grandes direto para Download/VetorialDrive (sem encher a memória do app) e atualiza o próprio app. */
@CapacitorPlugin(name = "VetorialDrive")
public class DriveNativo extends Plugin {
    private static volatile boolean cancelar = false;
    // Só o APK publicado neste repositório, sempre com SHA-256.
    private static final Pattern URL_PERMITIDA = Pattern.compile(
            "^https://github\\.com/tonysantquees95-code/vetorial-drive/releases/download/[^/\\s?#]+/(?:vetorialdrive|vetorial-drive)\\.apk$",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern SHA256 = Pattern.compile("^[0-9a-fA-F]{64}$");
    private static final long TAMANHO_MAXIMO = 512L * 1024 * 1024;

    private static String tipo(String nome) {
        int i = nome.lastIndexOf('.');
        String t = i < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(nome.substring(i + 1).toLowerCase(Locale.ROOT));
        return t == null ? "application/octet-stream" : t;
    }

    /** Nome seguro para gravar em Downloads: só o nome final, sem pasta, sem "../", sem ponto inicial nem controle. */
    private static String nomeSeguro(String nome) {
        String n = nome == null ? "" : nome.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1);
        n = n.replaceAll("[\\u0000-\\u001f\\u007f]", "_").trim();
        while (n.startsWith(".")) n = n.substring(1);
        if (n.isEmpty() || n.equals("..")) n = "arquivo";
        if (n.length() > 120) n = n.substring(0, 120);
        return n;
    }

    @PluginMethod
    public void baixar(final PluginCall call) {
        final String url = call.getString("url", ""), token = call.getString("token", ""), nome = nomeSeguro(call.getString("nome", "arquivo"));
        if (!url.startsWith("https://venus-servidor.tonysantquees95.workers.dev/drive/arquivo/")) { call.reject("Endereço não permitido."); return; }
        cancelar = false;
        getBridge().execute(new Runnable() {
            @Override public void run() {
                HttpURLConnection c = null;
                Uri destino = null;
                ContentResolver cr = getContext().getContentResolver();
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000); c.setReadTimeout(60000);
                    c.setRequestProperty("Authorization", "Bearer " + token);
                    int st = c.getResponseCode();
                    if (st >= 400) throw new Exception(st == 404 ? "Arquivo não encontrado no Drive." : "O servidor respondeu " + st + ".");
                    long total = c.getContentLengthLong(), feito = 0, ultimo = 0;
                    OutputStream saida;
                    File arquivo = null;
                    if (Build.VERSION.SDK_INT >= 29) {
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.Downloads.DISPLAY_NAME, nome);
                        v.put(MediaStore.Downloads.MIME_TYPE, tipo(nome));
                        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/VetorialDrive");
                        v.put(MediaStore.Downloads.IS_PENDING, 1);
                        destino = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                        if (destino == null) throw new Exception("Não consegui criar o arquivo em Downloads.");
                        saida = cr.openOutputStream(destino);
                    } else {
                        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "VetorialDrive");
                        dir.mkdirs();
                        arquivo = new File(dir, nome);
                        // confinamento: o arquivo final tem que ficar dentro de Downloads/VetorialDrive
                        if (!arquivo.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator)) throw new Exception("Nome de arquivo não permitido.");
                        saida = new FileOutputStream(arquivo);
                        destino = Uri.fromFile(arquivo);
                    }
                    try (InputStream in = c.getInputStream(); OutputStream o = saida) {
                        byte[] b = new byte[64 * 1024]; int l;
                        while ((l = in.read(b)) > 0) {
                            if (cancelar) throw new Exception("Cancelado.");
                            o.write(b, 0, l); feito += l;
                            long agora = System.currentTimeMillis();
                            if (agora - ultimo > 300) { ultimo = agora; JSObject d = new JSObject(); d.put("feito", feito); d.put("total", total); notifyListeners("progresso", d); }
                        }
                    }
                    if (total > 0 && feito < total) throw new Exception("A conexão caiu antes de terminar.");
                    if (Build.VERSION.SDK_INT >= 29) { ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.IS_PENDING, 0); cr.update(destino, v, null, null); }
                    JSObject r = new JSObject(); r.put("uri", destino.toString());
                    call.resolve(r);
                } catch (Exception e) {
                    if (destino != null) { try { cr.delete(destino, null, null); } catch (Exception ignora) { } }
                    call.reject(e.getMessage() == null ? e.toString() : e.getMessage());
                } finally { if (c != null) c.disconnect(); }
            }
        });
    }

    @PluginMethod
    public void cancelar(PluginCall call) { cancelar = true; call.resolve(); }

    /** Abrir é sempre escolha explícita da pessoa (baixar não chama isto) e nunca para executável/página. */
    @PluginMethod
    public void abrir(PluginCall call) {
        String nome = nomeSeguro(call.getString("nome", "")).toLowerCase(Locale.ROOT);
        if (nome.matches(".*\\.(apk|html?|xhtml|svg|js|mjs|jar|exe|msi|bat|cmd|sh|com|scr)$")) {
            call.reject("Esse tipo de arquivo não é aberto pelo Drive. Ele está salvo em Downloads/VetorialDrive.");
            return;
        }
        try {
            Uri u = Uri.parse(call.getString("uri", ""));
            Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(u, tipo(nome)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("Nenhum app para abrir esse tipo de arquivo."); }
    }

    // ---- Atualização do próprio app: baixar com barra de andamento e instalar quando a pessoa tocar.
    private volatile String atuEstado = "parada";
    private volatile long atuFeitos = 0, atuTotal = 0;
    private volatile String atuErro = "";
    private volatile String atuSha = "";
    private File atuArquivo = null;

    private boolean podeInstalar() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void pedirPermissaoDeInstalar() {
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) {
            try { Intent i = new Intent(Settings.ACTION_SECURITY_SETTINGS); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); } catch (Exception ignora) { }
        }
    }

    private static String sha256De(File arquivo) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(arquivo)) {
            byte[] b = new byte[64 * 1024];
            int n;
            while ((n = in.read(b)) > 0) md.update(b, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte x : md.digest()) hex.append(String.format("%02x", x));
        return hex.toString();
    }

    @PluginMethod
    public void baixarAtualizacao(final PluginCall call) {
        final String url = call.getString("url", "");
        final String sha = call.getString("sha256", "");
        final long tamanho = call.getLong("tamanho", 0L);
        if (url == null || sha == null || !URL_PERMITIDA.matcher(url).matches() || !SHA256.matcher(sha).matches() || tamanho > TAMANHO_MAXIMO) {
            call.reject("Endereço de atualização não permitido.");
            return;
        }
        if (!podeInstalar()) {
            pedirPermissaoDeInstalar();
            call.reject("Libere “Instalar apps desconhecidos” para o Drive na tela que abriu e toque em Baixar de novo.");
            return;
        }
        if ("baixando".equals(atuEstado)) { call.resolve(); return; }
        atuEstado = "baixando"; atuFeitos = 0; atuTotal = tamanho; atuErro = ""; atuArquivo = null; atuSha = sha;
        call.resolve();
        getBridge().execute(new Runnable() {
            @Override public void run() {
                try {
                    File apk = new File(getContext().getCacheDir(), "drive-atualizacao.apk");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(20000); c.setReadTimeout(60000);
                    try {
                        if (c.getResponseCode() != 200) throw new Exception("O download falhou (" + c.getResponseCode() + ").");
                        // o GitHub redireciona o download para o armazenamento dele; fora disso (ou sem https) não segue
                        URL fim = c.getURL();
                        String host = fim.getHost().toLowerCase(Locale.ROOT);
                        if (!"https".equals(fim.getProtocol()) || !(host.equals("github.com") || host.endsWith(".githubusercontent.com"))) {
                            throw new Exception("Endereço de atualização não permitido.");
                        }
                        if (c.getContentLengthLong() > 0) atuTotal = c.getContentLengthLong();
                        long feito = 0;
                        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                            byte[] b = new byte[64 * 1024]; int n;
                            while ((n = in.read(b)) > 0) {
                                feito += n;
                                if (feito > TAMANHO_MAXIMO) { apk.delete(); throw new Exception("A atualização é maior que o esperado. Nada foi instalado."); }
                                out.write(b, 0, n); atuFeitos = feito;
                            }
                        }
                    } finally { c.disconnect(); }
                    // rehash do arquivo já gravado, antes de considerar a atualização pronta
                    if (!sha.equalsIgnoreCase(sha256De(apk))) { apk.delete(); throw new Exception("O arquivo baixado não confere com o publicado. Nada foi instalado."); }
                    atuArquivo = apk;
                    atuEstado = "pronta";
                } catch (Exception e) {
                    atuErro = e.getMessage() == null ? "Não consegui baixar a atualização." : e.getMessage();
                    atuEstado = "erro";
                }
            }
        });
    }

    @PluginMethod
    public void progressoAtualizacao(PluginCall call) {
        JSObject o = new JSObject();
        o.put("estado", atuEstado); o.put("feitos", atuFeitos); o.put("total", atuTotal); o.put("erro", atuErro);
        call.resolve(o);
    }

    @PluginMethod
    public void instalarBaixada(final PluginCall call) {
        final File apk = atuArquivo;
        final String sha = atuSha;
        if (apk == null || !apk.isFile() || !SHA256.matcher(sha).matches()) { call.reject("Ainda não há atualização baixada."); return; }
        // reconfere o arquivo na hora de instalar: o que foi baixado pode ter sido trocado no cache
        getBridge().execute(new Runnable() {
            @Override public void run() {
                try {
                    if (apk.length() > TAMANHO_MAXIMO || !sha.equalsIgnoreCase(sha256De(apk))) {
                        apk.delete(); atuArquivo = null; atuEstado = "erro";
                        call.reject("O arquivo baixado não confere com o publicado. Nada foi instalado.");
                        return;
                    }
                    Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                    final Intent it = new Intent(Intent.ACTION_VIEW);
                    it.setDataAndType(uri, "application/vnd.android.package-archive");
                    it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    getActivity().runOnUiThread(new Runnable() {
                        @Override public void run() {
                            try { getContext().startActivity(it); call.resolve(); }
                            catch (Exception e) { call.reject("Não consegui abrir a instalação: " + e.getMessage()); }
                        }
                    });
                } catch (Exception e) { call.reject("Não consegui abrir a instalação: " + e.getMessage()); }
            }
        });
    }
}
