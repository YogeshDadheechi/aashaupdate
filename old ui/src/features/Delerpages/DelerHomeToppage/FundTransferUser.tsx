import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../../../reduxUtils/store';
import { SceneMap, TabBar, TabView } from 'react-native-tab-view';
import { hScale, SCREEN_WIDTH, wScale } from '../../../utils/styles/dimensions';
import { colors } from '../../../utils/styles/theme';
import FundRequestToDealer from './FundRequestToDealer';
import FundTransferRetailer from './FundTransferRetailer';
import useAxiosHook from '../../../utils/network/AxiosClient';
import { APP_URLS } from '../../../utils/network/urls';
import LinearGradient from 'react-native-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { useNavigation } from '../../../utils/navigation/NavigationService';
import AppBarSecond from '../../drawer/headerAppbar/AppBarSecond';

// ─── SVG ICONS ────────────────────────────────────────────────────────────────
const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`;

const transferSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>`;

const requestSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>`;

const walletSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V22H4V12"></path><path d="M22 7H2v5h20V7z"></path><path d="M12 22V7"></path><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>`;

// ─── COMPONENT ────────────────────────────────────────────────────────────────
const FundTransferUser = () => {
  const { colorConfig } = useSelector((state: RootState) => state.userInfo);
  const primaryColor  = colorConfig?.primaryColor  || '#6C63FF';
  const secondaryColor = colorConfig?.secondaryColor || '#A855F7';

  const [index, setIndex] = useState(0);
  const { post } = useAxiosHook();
  const navigation = useNavigation();

  const [routes] = useState([
    { key: 'FundTransferRetailer', title: 'Fund Transfer' },
    { key: 'FundRequestToDealer', title: 'Retailer Request' },
  ]);

  const renderScene = SceneMap({
    FundTransferRetailer: FundTransferRetailer,
    FundRequestToDealer:  FundRequestToDealer,
  });

  useEffect(() => {
    const retailerList = async () => {
      try {
        const response = await post({ url: APP_URLS.retailerlist });
        console.log(response);
      } catch {}
    };
    retailerList();
  }, []);

  const handleBack = () => navigation.goBack();

  // ─── CUSTOM TAB BAR ─────────────────────────────────────────────────────────
  const renderTabBar = (props: any) => (
    <View style={styles.tabBarWrapper}>
      <View style={styles.tabBarContainer}>
        {props.navigationState.routes.map((route: any, i: number) => {
          const focused  = i === index;
          const iconSvg  = i === 0 ? transferSvg : requestSvg;
          const iconColor = focused ? '#fff' : '#9CA3AF';

          const coloredIcon = iconSvg.replace(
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
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
<AppBarSecond title={'fund Transfer'}   />
   

      {/* ── TAB VIEW ── */}
      <View style={styles.tabViewContainer}>
        <TabView
          lazy
          navigationState={{ index, routes }}
          renderScene={renderScene}
          onIndexChange={setIndex}
          initialLayout={{ width: SCREEN_WIDTH }}
          renderTabBar={renderTabBar}
          style={styles.tabView}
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

  // ── Header ──
  headerGradient: {
    paddingBottom: hScale(24),
    borderBottomLeftRadius:  wScale(28),
    borderBottomRightRadius: wScale(28),
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop:        hScale(50),
    paddingHorizontal: wScale(16),
    marginBottom:      hScale(20),
  },
  backBtn: {
    width:          wScale(40),
    height:         wScale(40),
    borderRadius:   wScale(20),
    backgroundColor:'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems:     'center',
  },
  headerTitle: {
    fontSize:   wScale(18),
    fontWeight: '700',
    color:      '#fff',
    letterSpacing: 0.3,
  },

  // ── Balance Card ──
  balanceCard: {
    marginHorizontal: wScale(16),
    backgroundColor:  'rgba(255,255,255,0.18)',
    borderRadius:     wScale(18),
    padding:          wScale(16),
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    marginBottom:     hScale(16),
    borderWidth:      1,
    borderColor:      'rgba(255,255,255,0.25)',
  },
  balanceLeft: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           wScale(12),
  },
  walletIcon: {
    width:           wScale(46),
    height:          wScale(46),
    borderRadius:    wScale(23),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent:  'center',
    alignItems:      'center',
  },
  balanceLabel: {
    fontSize: wScale(11),
    color:    'rgba(255,255,255,0.75)',
    marginBottom: hScale(2),
  },
  balanceAmount: {
    fontSize:   wScale(22),
    fontWeight: '800',
    color:      '#fff',
  },
  balanceBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: wScale(12),
    paddingVertical:   hScale(5),
    borderRadius:      wScale(20),
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.4)',
  },
  balanceBadgeText: {
    fontSize:   wScale(11),
    color:      '#fff',
    fontWeight: '600',
  },

  // ── Stats ──
  statsRow: {
    flexDirection:    'row',
    marginHorizontal: wScale(16),
    backgroundColor:  'rgba(255,255,255,0.15)',
    borderRadius:     wScale(14),
    paddingVertical:  hScale(12),
    borderWidth:      1,
    borderColor:      'rgba(255,255,255,0.2)',
  },
  statItem: {
    flex:       1,
    alignItems: 'center',
  },
  statDivider: {
    width:           1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginVertical:  hScale(4),
  },
  statValue: {
    fontSize:     wScale(16),
    fontWeight:   '700',
    color:        '#fff',
    marginBottom: hScale(2),
  },
  statLabel: {
    fontSize: wScale(10),
    color:    'rgba(255,255,255,0.7)',
  },

  // ── Tab View ──
  tabViewContainer: {
    flex:       1,
    marginTop:  hScale(-1),
  },
  tabView: {
    flex: 1,
  },
  tabBarWrapper: {
    paddingHorizontal: wScale(16),
    paddingVertical:   hScale(14),
    backgroundColor:   '#F8F9FB',
  },
  tabBarContainer: {
    flexDirection:    'row',
    backgroundColor:  '#EEEEF3',
    borderRadius:     wScale(14),
    padding:          wScale(4),
    gap:              wScale(4),
  },
  tabItem: {
    flex:           1,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: hScale(10),
    borderRadius:    wScale(12),
    gap:             wScale(6),
    overflow:        'hidden',
  },
  tabItemActive: {
    shadowColor:   '#6C63FF',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius:  8,
    elevation:     6,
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

export default FundTransferUser;