import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/styles/ThemeProvider';

function AboutSection({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-3">
      <Text className="text-[10px] font-extrabold uppercase tracking-[2.5px] text-violet-300">
        {eyebrow}
      </Text>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

export function AboutScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 44 }}
      >
        <View className="mb-8 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl border border-violet-300/30 bg-violet-400/10">
              <Text className="text-base font-black text-violet-200">C.</Text>
            </View>
            <View>
              <Text className="text-[10px] font-bold tracking-[3px] text-violet-300">CINELOGUE</Text>
              <AppText variant="caption" muted>About the project</AppText>
            </View>
          </View>
          <PressableBack onPress={() => router.back()} />
        </View>

        <View className="mb-9 overflow-hidden rounded-[28px] border border-violet-300/20 bg-[#171020] p-6">
          <Text className="mb-3 text-[10px] font-extrabold uppercase tracking-[2.5px] text-violet-300">
            THE LAND OF CINEPHILES
          </Text>
          <Text className="text-[34px] font-black leading-[39px] tracking-[-1px] text-white">
            More than{ '\\n' } a watchlist.
          </Text>
          <Text className="mt-4 text-sm leading-6 text-[#C0B6CC]">
            A home for discovering stories, keeping track of what you watch, and finding your next favourite film or series.
          </Text>
        </View>

        <View className="gap-9">
          <AboutSection eyebrow="THE IDEA" title="Made for people who love stories">
            <AppText muted>
              CineLogue brings discovery and personal movie-and-series tracking together in one place. Explore what is trending, browse handpicked collections, and build a record of the stories you have watched and want to watch.
            </AppText>
          </AboutSection>

          <AboutSection eyebrow="WHAT YOU CAN DO" title="Your cinematic space">
            <View className="gap-3">
              {[
                ['Discover', 'Explore trending, popular and anticipated movies and series.'],
                ['Explore collections', 'Find handpicked shelves, hidden gems and Hindi hits.'],
                ['Keep track', 'Build your personal watchlist and keep your viewing life organised.'],
                ['Make it yours', 'Choose the visual theme that feels right for you.'],
              ].map(([heading, description]) => (
                <View key={heading} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                  <Text className="mb-1 text-sm font-bold text-violet-200">{heading}</Text>
                  <Text className="text-sm leading-5 text-[#A69BB8]">{description}</Text>
                </View>
              ))}
            </View>
          </AboutSection>

          <AboutSection eyebrow="THE PEOPLE" title="The team behind CineLogue">
            <View className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <Text className="text-sm leading-6 text-[#A69BB8]">
                Built by a small team of movie and technology enthusiasts. We will add the team introductions and individual contributions here.
              </Text>
            </View>
          </AboutSection>

          <AboutSection eyebrow="A NOTE" title="Still growing">
            <AppText muted>
              CineLogue is a work in progress. We are building it feature by feature, with the goal of making discovering and enjoying movies and series feel more personal.
            </AppText>
          </AboutSection>
        </View>

        <View className="mt-10 items-center border-t border-white/10 pt-6">
          <Text className="text-xs font-bold tracking-[2px] text-violet-300">CINELOGUE</Text>
          <Text className="mt-2 text-xs text-[#82778F]">Made for the love of stories.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

function PressableBack({ onPress }: { onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={onPress}
      className="h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]"
    >
      <Text style={{ color: theme.colors.text }} className="text-lg">‹</Text>
    </Pressable>
  );
}
