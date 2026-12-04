package app.pigmo.palettes.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;

import app.pigmo.palettes.MainActivity;
import app.pigmo.palettes.R;

/** Home-screen widget: today's palette. Tapping it opens the palette in the app. */
public class PaletteWidget extends AppWidgetProvider {
    private static final int[] SWATCHES = {R.id.swatch0, R.id.swatch1, R.id.swatch2, R.id.swatch3, R.id.swatch4};

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(context, manager, id);
        scheduleMidnight(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        render(context, manager, id);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) updateAll(context);
        else super.onReceive(context, intent);
    }

    @Override
    public void onDisabled(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(refreshIntent(context));
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, PaletteWidget.class));
        if (ids.length > 0) new PaletteWidget().onUpdate(context, manager, ids);
    }

    private static void render(Context context, AppWidgetManager manager, int id) {
        DailyPalette p = DailyPalette.today();
        Bundle options = manager.getAppWidgetOptions(id);
        int width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        boolean labels = width >= 200 && height >= 90;
        boolean header = height >= 90;

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_palette);
        views.setViewVisibility(R.id.header, header ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.scheme, p.scheme);
        for (int i = 0; i < SWATCHES.length; i++) {
            String c = p.colors[i];
            views.setInt(SWATCHES[i], "setBackgroundColor", Color.parseColor(c));
            views.setTextViewText(SWATCHES[i], labels ? c.substring(1) : "");
            views.setTextColor(SWATCHES[i], Color.parseColor(DailyPalette.onColor(c)));
        }

        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("pigmo://palette/" + p.slug()), context, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(id, views);
    }

    /** Wakes the widget just after local midnight so a new day brings a new palette. Inexact, so no alarm permission needed. */
    private static void scheduleMidnight(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) return;
        Calendar next = Calendar.getInstance();
        next.add(Calendar.DAY_OF_MONTH, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 5);
        next.set(Calendar.MILLISECOND, 0);
        alarms.set(AlarmManager.RTC, next.getTimeInMillis(), refreshIntent(context));
    }

    private static PendingIntent refreshIntent(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        Intent intent = new Intent(context, PaletteWidget.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, manager.getAppWidgetIds(new ComponentName(context, PaletteWidget.class)));
        return PendingIntent.getBroadcast(context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
