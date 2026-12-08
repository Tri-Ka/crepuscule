package net.alwaysdata.crepuscule;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;

/**
 * Appli Android de Crépuscule : le jeu en ligne affiché dans une WebView à elle, en plein écran.
 *
 * Aucun navigateur n'intervient (contrairement à l'ancienne « Trusted Web Activity ») : pas de message « Exécuté avec
 * … », pas de lecteur multimédia dans les notifications, pas de protections de navigateur qui bloqueraient une page.
 * Le jeu reste sur le site : une mise à jour du site arrive dans l'appli sans la réinstaller.
 */
public class MainActivity extends Activity {

    /** Adresse ouverte au lancement (?app=1 : le site sait qu'il tourne dans l'appli). */
    private static final String START_URL = "https://crepuscule.alwaysdata.net/?app=1";

    /** Seul site ouvert dans l'appli ; tout autre lien part dans le navigateur du téléphone. */
    private static final String HOST = "crepuscule.alwaysdata.net";

    /** Signature ajoutée à l'agent utilisateur : le site reconnaît l'appli (src/web/install.html). */
    private static final String APP_TAG = " CrepusculeApp/" + BuildConfig.VERSION_NAME;

    /** Couleur de fond du jeu, derrière le logo de lancement. */
    private static final int BACKGROUND = Color.rgb(11, 13, 20);

    private WebView web;
    private View splash;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        web = createWebView();
        splash = createSplash();
        root.addView(web, fill());
        root.addView(splash, fill());
        setContentView(root);
        hideSystemBars();

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
    }

    /** WebView réglée pour le jeu : JavaScript, stockage local, cookies de connexion, sons sans geste préalable. */
    @SuppressLint("SetJavaScriptEnabled")
    private WebView createWebView() {
        WebView view = new WebView(this);
        view.setBackgroundColor(BACKGROUND);

        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false); // un lien « nouvelle fenêtre » s'ouvre ici même
        s.setUserAgentString(s.getUserAgentString() + APP_TAG);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(view, false);

        view.setWebViewClient(new GameClient());
        view.setDownloadListener((url, ua, disposition, mime, length) -> openOutside(Uri.parse(url)));
        return view;
    }

    /** Logo du jeu sur fond sombre, montré jusqu'à la fin du premier chargement. */
    private View createSplash() {
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.splash);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        logo.setBackgroundColor(BACKGROUND);
        return logo;
    }

    /** Fait disparaître le logo de lancement en fondu (une seule fois). */
    private void hideSplash() {
        if (splash == null) return;
        final View s = splash;
        splash = null;
        s.animate().alpha(0f).setDuration(300).withEndAction(() -> s.setVisibility(View.GONE)).start();
    }

    /** Liens du jeu ouverts dans l'appli, liens extérieurs dans le navigateur du téléphone. */
    private class GameClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            openOutside(url);
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            hideSplash();
        }
    }

    /** Ouvre une adresse hors de l'appli (navigateur, messagerie…), sans planter si rien ne sait l'ouvrir. */
    private void openOutside(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            /* rien pour l'ouvrir : on reste dans le jeu */
        }
    }

    /** Plein écran : barres d'état et de navigation cachées, réaffichées un instant par un glissement du bord. */
    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            w.getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars(); // après un clavier ou une fenêtre du système
    }

    /** Retour : page précédente s'il y en a une, sinon l'appli passe en arrière-plan (la partie n'est pas fermée). */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    /** Appli en arrière-plan : le jeu est mis en pause (musique coupée, minuteries arrêtées), la connexion gardée. */
    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        web.pauseTimers();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.resumeTimers();
        web.onResume();
        hideSystemBars();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private static FrameLayout.LayoutParams fill() {
        return new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
    }
}
