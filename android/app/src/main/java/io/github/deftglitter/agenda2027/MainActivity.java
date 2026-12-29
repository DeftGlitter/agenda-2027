package io.github.deftglitter.agenda2027;

import androidx.browser.customtabs.CustomTabsCallback;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * La clase base cierra la app a propósito si la web falla al abrirse (por ejemplo, el primer
 * arranque sin conexión). Aquí se prefiere que el navegador muestre su aviso.
 */
public class MainActivity extends LauncherActivity {
    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        return new CustomTabsCallback();
    }
}
