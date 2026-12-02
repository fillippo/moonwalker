package com.alvarvaillo.moonwalker;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class MoonWalkerCompactWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            MoonWalkerWidgetHelper.updateCompactWidget(context, appWidgetManager, appWidgetId);
        }
    }
}
