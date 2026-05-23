import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { setAiSettingsListener } from "@/data/store";
import { setUserOpenaiKey } from "@/lib/api";

SplashScreen.preventAutoHideAsync();

// 把 AI 设置（用户自带 OpenAI key）从 store 推到 lib/api 层
setAiSettingsListener((s) => {
  setUserOpenaiKey(s.useCustomKey ? s.customOpenaiKey : null);
});

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: "返回",
        headerTitleStyle: { fontFamily: "Inter_600SemiBold" },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="chapter/[id]"
        options={{ title: "章节详情", presentation: "card" }}
      />
      <Stack.Screen name="topic/[id]" options={{ title: "专题突破" }} />
      <Stack.Screen name="diagnosis" options={{ title: "今日诊断" }} />
      <Stack.Screen name="plotter" options={{ title: "绘制图像" }} />
      <Stack.Screen name="paper" options={{ title: "组卷智能体" }} />
      <Stack.Screen name="recommend" options={{ title: "个性化推荐" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView>
            <KeyboardProvider>
              <StatusBar style="dark" />
              <RootLayoutNav />
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
