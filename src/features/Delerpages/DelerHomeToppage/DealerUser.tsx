import { translate } from "../../../utils/languageUtils/I18n";
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import AppBarSecond from '../../drawer/headerAppbar/AppBarSecond';
import { useSelector } from 'react-redux';
import { RootState } from '../../../reduxUtils/store';
import { hScale, SCREEN_WIDTH, wScale } from '../../../utils/styles/dimensions';
import { SceneMap, TabView } from 'react-native-tab-view';
import CreateUser from './CreateUser';
import RetailerList from './RetailerList';
import LinearGradient from 'react-native-linear-gradient';
import { SvgXml } from 'react-native-svg';

// ─── SVG ICONS ────────────────────────────────────────────────────────────────
const userListSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`;

const createUserSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle><line x1="12" y1="17" x2="12" y2="23"></line><line x1="9" y1="20" x2="15" y2="20"></line></svg>`;

// ─── COMPONENT ────────────────────────────────────────────────────────────────
const DealerUser = () => {
  const { colorConfig } = useSelector((state: RootState) => state.userInfo);
  const primaryColor   = colorConfig?.primaryColor   || '#6C63FF';
  const secondaryColor = colorConfig?.secondaryColor || '#A855F7';

  const [index, setIndex] = useState(0);

  const [routes] = useState([
    { key: 'UsersList',   title: 'Users List'  },
    { key: 'CreateUsers', title: 'Create User' },
  ]);

  const renderScene = SceneMap({
    UsersList:   RetailerList,
    CreateUsers: CreateUser,
  });

  const ICONS = [userListSvg, createUserSvg];

  // ─── CUSTOM TAB BAR ─────────────────────────────────────────────────────────
  const renderTabBar = () => (
    <View style={styles.tabBarWrapper}>
      <View style={styles.tabBarContainer}>
        {routes.map((route, i) => {
          const focused     = i === index;
          const iconColor   = focused ? '#fff' : '#9CA3AF';
          const coloredIcon = ICONS[i].replace(
            /stroke="currentColor"/g,
            `stroke="${iconColor}"`
          );

          return (
            <TouchableOpacity
              key={route.key}
              style={[styles.tabItem, focused && styles.tabItemActive]}
              onPress={() => setIndex(i)}
              activeOpacity={0.8}
            >
              {focused && (
                <LinearGradient
                  colors={[primaryColor, secondaryColor]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                  borderRadius={wScale(12)}
                />
              )}
              <SvgXml xml={coloredIcon} style={styles.tabIcon} />
              <Text style={[
                styles.tabLabel,
                { color: focused ? '#fff' : '#9CA3AF' },
                focused && styles.tabLabelActive,
              ]}>
                {route.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.main}>
      <AppBarSecond title="All Users" />

     

      {/* ── Tab View ── */}
      <View style={styles.container}>
        <TabView
          lazy
          navigationState={{ index, routes }}
          renderScene={renderScene}
          onIndexChange={setIndex}
          initialLayout={{ width: SCREEN_WIDTH }}
          renderTabBar={renderTabBar}
        />
      </View>
    </View>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  main: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  header: {
    marginBottom:      hScale(5),
    flexDirection:     'row',
    borderRadius:      100,
    paddingHorizontal: wScale(10),
    justifyContent:    'center',
    paddingVertical:   hScale(4),
    borderWidth:       wScale(0.8),
    minWidth:          wScale(190),
    alignSelf:         'center',
    alignItems:        'center',
    borderColor:       '#fff',
  },
  remainText: {
    fontSize:   wScale(14),
    color:      '#fff',
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
  },

  // ── Tab Bar ──
  tabBarWrapper: {
    paddingHorizontal: wScale(16),
    paddingVertical:   hScale(14),
    backgroundColor:   '#F8F9FB',
  },
  tabBarContainer: {
    flexDirection:   'row',
    backgroundColor: '#EEEEF3',
    borderRadius:    wScale(14),
    padding:         wScale(4),
    gap:             wScale(4),
  },
  tabItem: {
    flex:            1,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    paddingVertical: hScale(10),
    borderRadius:    wScale(12),
    gap:             wScale(6),
    overflow:        'hidden',
  },
  tabItemActive: {
    shadowColor:    '#6C63FF',
    shadowOffset:   { width: 0, height: 4 },
    shadowOpacity:  0.3,
    shadowRadius:   8,
    elevation:      6,
  },
  tabIcon: {
    width:  wScale(18),
    height: wScale(18),
  },
  tabLabel: {
    fontSize: wScale(12),
    color:    '#9CA3AF',
  },
  tabLabelActive: {
    fontWeight: '700',
  },
});

export default DealerUser;