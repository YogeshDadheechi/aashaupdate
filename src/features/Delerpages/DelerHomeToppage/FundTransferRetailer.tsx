import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View, StyleSheet, TouchableOpacity,
    Text, TextInput, ToastAndroid,
} from 'react-native';
import DynamicButton from '../../drawer/button/DynamicButton';
import FlotingInput from '../../drawer/securityPages/FlotingInput';
import OnelineDropdownSvg from '../../drawer/svgimgcomponents/simpledropdown';
import { hScale, SCREEN_HEIGHT, wScale } from '../../../utils/styles/dimensions';
import { colors } from '../../../utils/styles/theme';
import { BottomSheet } from '@rneui/themed';
import { APP_URLS } from '../../../utils/network/urls';
import useAxiosHook from '../../../utils/network/AxiosClient';
import ClosseModalSvg2 from '../../drawer/svgimgcomponents/ClosseModal2';
import { FlashList } from '@shopify/flash-list';
import { encrypt } from '../../../utils/encryptionUtils';
import { useSelector } from 'react-redux';
import { RootState } from '../../../reduxUtils/store';
import NoDatafound from '../../drawer/svgimgcomponents/Nodatafound';
import OTPModal from '../../../components/OTPModal';
import ShowLoader from '../../../components/ShowLoder';
import ShowEye from '../../drawer/HideShowImgBtn/ShowEye';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

// ─── Constants ────────────────────────────────────────────────────────────────

const PAYMENT_MODES = ['Cash', 'Credit', 'Branch/Cms Deposit', 'Online Transfer', 'Wallet', 'Charge Back'] as const;
const PAYMENT_TYPES = ['NEFT', 'IMPS', 'RTGS', 'UPI', 'Same Bank'] as const;
type PaymentMode = typeof PAYMENT_MODES[number] | '';

// ─── Types ────────────────────────────────────────────────────────────────────

interface RetailerItem {
    UserID: string;
    Name: string;
    firmName: string;
    Mobile: string;
    RemainAmt: number;
    currentcr: number;
}

interface TransferPayload {
    hdMDDLM: string;
    hdPaymentMode: string;
    hdPaymentAmount: string;
    hdMDDepositeSlipNo: string;
    hdMDTransferType: string;
    hdMDcollection: string;
    hdMDComments: string;
    hdMDaccountno: string;
    hdMDutrno: string;
    hdMDwallet: string;
    hdMDwalletno: string;
    hdMDtransationno: string;
    hdMDsettelment: string;
    hdMDCreditDetail: string;
    hdMDsubject: string;
    hdMDBank: string;
    txtcode: string;
    transferid: string;
    value1: string;
    value2: string;
}

// ─── Helper ───────────────────────────────────────────────────────────────────

const toast = (msg: string) => ToastAndroid.show(msg, ToastAndroid.BOTTOM);

const buildPayload = (
    enc: { encryptedData: string[]; keyEncode: string; ivEncode: string },
    amount: string,
    overrides: Partial<TransferPayload> = {}
): TransferPayload => ({
    hdMDDLM: enc.encryptedData[0] || '',
    hdPaymentMode: enc.encryptedData[1] || '',
    hdPaymentAmount: amount,
    hdMDDepositeSlipNo: '',
    hdMDTransferType: '',
    hdMDcollection: '',
    hdMDComments: '',
    hdMDaccountno: '',
    hdMDutrno: '',
    hdMDwallet: '',
    hdMDwalletno: '',
    hdMDtransationno: '',
    hdMDsettelment: '',
    hdMDCreditDetail: '',
    hdMDsubject: '',
    hdMDBank: '',
    txtcode: enc.encryptedData[2] || '',
    transferid: enc.encryptedData[3] || '',
    value1: enc.keyEncode,
    value2: enc.ivEncode,
    ...overrides,
});

// ─── Component ────────────────────────────────────────────────────────────────

const FundTransferRetailer = () => {
    const { userId } = useSelector((state: RootState) => state.userInfo);
    const { post, get } = useAxiosHook();

    // ── Form state ──────────────────────────────────────────────────────────
    const [retailerData, setRetailerData] = useState<RetailerItem | null>(null);
    const [paymentMode, setPaymentMode] = useState<PaymentMode>('');
    const [paymentType, setPaymentType] = useState('');
    const [amount, setAmount] = useState('');
    const [collectionBy, setCollectionBy] = useState('');
    const [comment, setComment] = useState('');
    const [subject, setSubject] = useState('');
    const [pin, setPin] = useState('');
    const [bankName, setBankName] = useState('');
    const [accountNo, setAccountNo] = useState('');
    const [depositSlip, setDepositSlip] = useState('');
    const [walletName, setWalletName] = useState('');
    const [walletNo, setWalletNo] = useState('');
    const [transactionNo, setTransactionNo] = useState('');
    const [utrNo, setUtrNo] = useState('');
    const [txnId, setTxnId] = useState('');

    // ── UI state ────────────────────────────────────────────────────────────
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmit, setIsSubmit] = useState(false);
    const [secureEntry, setSecureEntry] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Bottom-sheet visibility — single state instead of 3 booleans
    type Sheet = 'retailer' | 'paymentMode' | 'bankWallet' | 'paymentType' | null;
    const [activeSheet, setActiveSheet] = useState<Sheet>(null);
    const closeSheet = useCallback(() => { setActiveSheet(null); setSearchQuery(''); }, []);

    // ── Data ────────────────────────────────────────────────────────────────
    const [retailerList, setRetailerList] = useState<RetailerItem[]>([]);
    const [dealerBankList, setDealerBankList] = useState<any[]>([]);
    const [dealerWalletList, setDealerWalletList] = useState<any[]>([]);
    const [cbStatus, setCBStatus] = useState(false);
    const [otpModalVisible, setOtpModalVisible] = useState(false);
    const [mobileOtp, setMobileOtp] = useState('');

    // ── Effects ─────────────────────────────────────────────────────────────
    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            try {
                const [retailers, cbStat] = await Promise.all([
                    post({ url: APP_URLS.retailerlist }),
                    post({ url: APP_URLS.D_CB_status }),
                ]);
                if (cancelled) return;
                setRetailerList(retailers);
                setCBStatus(cbStat?.status === 'Y');
            } catch (e) {
                console.error('Init error:', e);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        init();
        fetchDealerBankList();
        return () => { cancelled = true; };
    }, []);

    const fetchDealerBankList = async () => {
        try {
            const response = await get({ url: 'api/data/DealerBankList' });
            const channel = response?.DealerBankwalletlist?.bindALLWallet?.channel;
            if (!channel) return;
            setDealerWalletList(channel.dealerbanklist ?? []);
            setDealerBankList(channel.DealerWalletlist ?? []);
        } catch (e) {
            console.error('DealerBankList error:', e);
        }
    };

    // ── Reset ────────────────────────────────────────────────────────────────
    const clearAll = useCallback(() => {
        setRetailerData(null);
        setPaymentMode('');
        setPaymentType('');
        setAmount('');
        setCollectionBy('');
        setComment('');
        setSubject('');
        setPin('');
        setBankName('');
        setAccountNo('');
        setDepositSlip('');
        setWalletName('');
        setWalletNo('');
        setTransactionNo('');
        setUtrNo('');
        setTxnId('');
        setIsSubmit(false);
        setIsLoading(false);
    }, []);

    // ── API: Generate unique txn ID ──────────────────────────────────────────
    const generateTxnId = useCallback(async (): Promise<string | null> => {
        if (!amount || !retailerData?.UserID || !paymentMode || !comment) {
            toast('Complete all fields');
            return null;
        }
        setIsLoading(true);
        try {
            const response = await get({ url: 'api/data/dlm_to_Rem_Generate_Unique_ID' });
            const id: string = response?.Message ?? response?.Mecssage ?? '';
            if (id) {
                setTxnId(id);
                setIsSubmit(true);
            }
            return id || null;
        } catch (e) {
            console.error('UniqueId error:', e);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, [amount, retailerData, paymentMode, comment, get]);

    // ── API: Submit transfer (unified) ───────────────────────────────────────
    const submitTransfer = useCallback(async (payload: TransferPayload) => {
        setIsLoading(true);
        try {
            const response = await post({ url: 'api/data/jlklkj', data: payload });
            if (response?.Response === 'Failed') {
                toast(response.Message);
            } else {
                toast(response?.Message ?? 'Success');
            }
            clearAll();
        } catch (e) {
            console.error('Transfer error:', e);
        } finally {
            setIsLoading(false);
        }
    }, [post, clearAll]);

    // ── Submit: Cash / Credit ────────────────────────────────────────────────
    const handleCashCredit = useCallback(async () => {
        if (!amount || !retailerData?.UserID || !paymentMode || !pin || !txnId) {
            toast('Please fill in all required fields.');
            setIsLoading(false);
            return;
        }
        const enc = await encrypt([retailerData.UserID, paymentMode, pin, txnId, collectionBy, comment]);
        await submitTransfer(buildPayload(enc, amount, {
            hdMDcollection: enc.encryptedData[4],
            hdMDComments: enc.encryptedData[5],
        }));
    }, [amount, retailerData, paymentMode, pin, txnId, collectionBy, comment, submitTransfer]);

    // ── Submit: Branch / CMS Deposit ────────────────────────────────────────
    const handleBranchDeposit = useCallback(async () => {
        if (!amount || !retailerData?.UserID || !paymentMode || !pin || !txnId || !accountNo || !comment || !bankName || !depositSlip) {
            toast('Please fill in all required fields.');
            setIsLoading(false);
            return;
        }
        const enc = await encrypt([retailerData.UserID, paymentMode, pin, txnId, accountNo, comment, bankName, depositSlip]);
        await submitTransfer(buildPayload(enc, amount, {
            hdMDDepositeSlipNo: enc.encryptedData[7],
            hdMDComments: enc.encryptedData[5],
            hdMDaccountno: enc.encryptedData[4],
            hdMDBank: enc.encryptedData[6],
        }));
    }, [amount, retailerData, paymentMode, pin, txnId, accountNo, comment, bankName, depositSlip, submitTransfer]);

    // ── Submit: Online Transfer ──────────────────────────────────────────────
    const handleOnlineTransfer = useCallback(async () => {
        if (!amount || !retailerData?.UserID || !paymentMode || !pin || !txnId || !accountNo || !utrNo || !bankName || !paymentType) {
            toast('Please fill in all required fields.');
            setIsLoading(false);
            return;
        }
        const enc = await encrypt([retailerData.UserID, paymentMode, pin, txnId, accountNo, utrNo, bankName, paymentType]);
        await submitTransfer(buildPayload(enc, amount, {
            hdMDTransferType: enc.encryptedData[7],
            hdMDaccountno: enc.encryptedData[4],
            hdMDutrno: enc.encryptedData[5],
            hdMDBank: enc.encryptedData[6],
        }));
    }, [amount, retailerData, paymentMode, pin, txnId, accountNo, utrNo, bankName, paymentType, submitTransfer]);

    // ── Submit: Wallet ───────────────────────────────────────────────────────
    const handleWallet = useCallback(async () => {
        if (!amount || !retailerData?.UserID || !paymentMode || !pin || !transactionNo || !walletName || !walletNo || !paymentType) {
            toast('Please fill in all required fields.');
            setIsLoading(false);
            return;
        }
        const enc = await encrypt([retailerData.UserID, paymentMode, pin, txnId, walletName, walletNo, paymentType, transactionNo]);
        await submitTransfer(buildPayload(enc, amount, {
            hdMDwallet: enc.encryptedData[4],
            hdMDwalletno: enc.encryptedData[5],
            hdMDtransationno: enc.encryptedData[7],
            hdMDBank: enc.encryptedData[6],
        }));
    }, [amount, retailerData, paymentMode, pin, txnId, walletName, walletNo, paymentType, transactionNo, submitTransfer]);

    // ── Submit: Charge Back ──────────────────────────────────────────────────
    const handleChargeBack = useCallback(async (id: string) => {
        if (!retailerData?.UserID || !paymentMode || !subject || !comment || !amount || isNaN(Number(amount))) {
            toast('Complete all fields');
            return;
        }
        const enc = await encrypt([retailerData.UserID, paymentMode, pin, id, subject, comment]);
        await submitTransfer(buildPayload(enc, amount, {
            hdMDsubject: enc.encryptedData[4],
            hdMDComments: enc.encryptedData[5],
        }));
    }, [retailerData, paymentMode, subject, comment, amount, pin, submitTransfer]);

    // ── OTP flow ─────────────────────────────────────────────────────────────
    const handleOtp = useCallback(async () => {
        try {
            const status = await post({ url: 'api/data/CheckOTPChargebackonoff' });
            if (status?.status !== 'Y') {
                await handleChargeBack(txnId);
                return;
            }
            const url = mobileOtp
                ? APP_URLS.verify_D_CB_otp + mobileOtp
                : APP_URLS.send_y_D_CB_otp + retailerData?.UserID;
            const res = await post({ url });
            if (mobileOtp) {
                if (res === 'Wrong OTP') {
                    toast(res);
                } else {
                    const id = await generateTxnId();
                    if (id) await handleChargeBack(id);
                    setOtpModalVisible(false);
                }
                setMobileOtp('');
            } else {
                if (res) {
                    setIsSubmit(false);
                    setOtpModalVisible(true);
                } else {
                    toast('Failed to send OTP');
                }
            }
        } catch (e) {
            console.error('OTP error:', e);
        }
    }, [mobileOtp, retailerData, txnId, generateTxnId, handleChargeBack, post]);

    // ── Main submit dispatcher ────────────────────────────────────────────────
    const handleSubmit = useCallback(async () => {
        setIsLoading(true);
        switch (paymentMode) {
            case 'Cash':
            case 'Credit':
                await handleCashCredit();
                break;
            case 'Charge Back':
                setIsSubmit(false);
                await handleOtp();
                break;
            case 'Branch/Cms Deposit':
                await handleBranchDeposit();
                break;
            case 'Online Transfer':
                await handleOnlineTransfer();
                break;
            case 'Wallet':
                await handleWallet();
                break;
            default:
                toast('Invalid payment mode');
                setIsLoading(false);
        }
    }, [paymentMode, handleCashCredit, handleOtp, handleBranchDeposit, handleOnlineTransfer, handleWallet]);

    // ── Filtered list (memoized) ──────────────────────────────────────────────
    const getFilteredList = useCallback((data: any[]) => {
        const q = searchQuery.toLowerCase();
        if (!q) return data;
        return data.filter(item => {
            if (typeof item === 'string') return item.toLowerCase().includes(q);
            return (
                item.Name?.toLowerCase().includes(q) ||
                item.firmName?.toLowerCase().includes(q) ||
                item.Mobile?.toLowerCase().includes(q) ||
                item.banknm?.toLowerCase().includes(q) ||
                item.walletname?.toLowerCase().includes(q)
            );
        });
    }, [searchQuery]);

    // ── Button label ──────────────────────────────────────────────────────────
    const buttonLabel = useMemo(() => {
        if (paymentMode === 'Charge Back' && cbStatus) return 'Get OTP';
        return isSubmit ? 'Confirm Transfer' : 'Submit';
    }, [paymentMode, cbStatus, isSubmit]);

    const onMainButtonPress = useCallback(async () => {
        if (isSubmit) {
            await handleSubmit();
        } else {
            await generateTxnId();
        }
    }, [isSubmit, handleSubmit, generateTxnId]);

    // ─── Render helpers ────────────────────────────────────────────────────

    const renderRetailerOrModeList = useCallback(() => {
        const data = activeSheet === 'paymentMode' ? PAYMENT_MODES : retailerList;
        return (
            <FlashList
                data={getFilteredList(data as any[])}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.operatorview}
                        onPress={() => {
                            if (activeSheet === 'paymentMode') {
                                setPaymentMode(item as PaymentMode);
                                setIsSubmit(false);
                            } else {
                                setRetailerData(item as RetailerItem);
                            }
                            closeSheet();
                        }}
                    >
                        <Text style={styles.operatornametext}>
                            {typeof item === 'string'
                                ? item
                                : `${item.Name}\n${item.firmName}\n${item.Mobile}\nMain Balance: ${item.RemainAmt}\nCredit: ${item.currentcr}`
                            }
                        </Text>
                    </TouchableOpacity>
                )}
                estimatedItemSize={70}
            />
        );
    }, [activeSheet, retailerList, getFilteredList, closeSheet]);

    const renderBankWalletList = useCallback(() => {
        const data = paymentMode === 'Wallet' ? dealerWalletList : dealerBankList;
        const filtered = getFilteredList(data);
        if (filtered.length === 0) return <NoDatafound />;
        return (
            <FlashList
                data={filtered}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.operatorview}
                        onPress={() => {
                            if (paymentMode === 'Wallet') {
                                setWalletName(item.walletname);
                                setWalletNo(item.walletno);
                            } else {
                                setBankName(item.banknm);
                            }
                            closeSheet();
                        }}
                    >
                        <Text ellipsizeMode="tail" numberOfLines={1} style={styles.operatornametext}>
                            {paymentMode === 'Wallet' ? item.walletname : item.banknm}
                        </Text>
                    </TouchableOpacity>
                )}
                estimatedItemSize={50}
            />
        );
    }, [paymentMode, dealerWalletList, dealerBankList, getFilteredList, closeSheet]);

    const renderPaymentTypeList = useCallback(() => (
        <FlashList
            data={getFilteredList([...PAYMENT_TYPES])}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
                <TouchableOpacity
                    style={styles.operatorview}
                    onPress={() => { setPaymentType(item); closeSheet(); }}
                >
                    <Text ellipsizeMode="tail" numberOfLines={1} style={styles.operatornametext}>{item}</Text>
                </TouchableOpacity>
            )}
            estimatedItemSize={50}
        />
    ), [getFilteredList, closeSheet]);

    const isOnlineOrBranch = paymentMode === 'Branch/Cms Deposit' || paymentMode === 'Online Transfer';

    // ─── JSX ───────────────────────────────────────────────────────────────

    return (
        <View style={styles.root}>
            <KeyboardAwareScrollView
                style={styles.scrollStyle}
                contentContainerStyle={styles.scrollContent}
                enableOnAndroid
                extraScrollHeight={130}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.container}>

                    {/* Retailer Selector */}
                    <TouchableOpacity onPress={() => setActiveSheet('retailer')}>
                        <FlotingInput editable={false} label="Select Retailer" value={retailerData?.Name ?? ''} />
                        <View style={styles.righticon}><OnelineDropdownSvg /></View>
                    </TouchableOpacity>

                    {/* Payment Mode Selector */}
                    <TouchableOpacity onPress={() => setActiveSheet('paymentMode')}>
                        <FlotingInput editable={false} label="Select Payment Mode" value={paymentMode} />
                        <View style={styles.righticon}><OnelineDropdownSvg /></View>
                    </TouchableOpacity>

                    {/* Payment Type (Online Transfer only) */}
                    {paymentMode === 'Online Transfer' && (
                        <TouchableOpacity onPress={() => setActiveSheet('paymentType')}>
                            <FlotingInput editable={false} label="Select Payment Type" value={paymentType} />
                            <View style={styles.righticon}><OnelineDropdownSvg /></View>
                        </TouchableOpacity>
                    )}

                    {/* Bank Selector (Branch / Online) */}
                    {isOnlineOrBranch && (
                        <>
                            <TouchableOpacity onPress={() => setActiveSheet('bankWallet')}>
                                <FlotingInput editable={false} label="Select Dealer Bank" value={bankName} />
                                <View style={styles.righticon}><OnelineDropdownSvg /></View>
                            </TouchableOpacity>
                            <FlotingInput label="Account No." value={accountNo} keyboardType="number-pad" onChangeTextCallback={setAccountNo} />
                        </>
                    )}

                    {paymentMode === 'Online Transfer' && (
                        <FlotingInput label="UTR No." value={utrNo} keyboardType="number-pad" onChangeTextCallback={setUtrNo} />
                    )}

                    {paymentMode === 'Branch/Cms Deposit' && (
                        <FlotingInput label="Deposit Slip No." value={depositSlip} keyboardType="number-pad" onChangeTextCallback={setDepositSlip} />
                    )}

                    {/* Wallet fields */}
                    {paymentMode === 'Wallet' && (
                        <>
                            <TouchableOpacity onPress={() => setActiveSheet('bankWallet')}>
                                <FlotingInput editable={false} label="Select Wallet" value={walletName} />
                                <View style={styles.righticon}><OnelineDropdownSvg /></View>
                            </TouchableOpacity>
                            <FlotingInput label="Wallet No." value={walletNo} editable={false} keyboardType="number-pad" onChangeTextCallback={setWalletNo} />
                            <FlotingInput label="Transaction No." value={transactionNo} keyboardType="number-pad" onChangeTextCallback={setTransactionNo} />
                        </>
                    )}

                    {/* Amount */}
                    <FlotingInput label="Enter Amount" value={amount} keyboardType="number-pad" maxLength={10} onChangeTextCallback={setAmount} />

                    {paymentMode === 'Charge Back' && (
                        <FlotingInput label="Subject (Reason)" value={subject} onChangeTextCallback={setSubject} />
                    )}
                    {paymentMode === 'Cash' && (
                        <FlotingInput label="Collection By" value={collectionBy} onChangeTextCallback={setCollectionBy} />
                    )}
                    {paymentMode !== 'Online Transfer' && (
                        <FlotingInput label="Comment" value={comment} onChangeTextCallback={setComment} />
                    )}

                    {/* Post-submission fields */}
                    {isSubmit && (
                        <>
                            <FlotingInput label="Transaction ID" value={txnId} editable={false} onChangeTextCallback={setTxnId} />
                            <FlotingInput label="Old Credit ₹" value={retailerData?.currentcr != null ? `₹ ${retailerData.currentcr}` : '₹ 0'} editable={false} />
                            <FlotingInput label="Remaining Balance ₹" value={retailerData?.RemainAmt != null ? `₹ ${retailerData.RemainAmt}` : '₹ 0'} editable={false} />
                            <FlotingInput label="Mobile" value={retailerData?.Mobile ?? ''} editable={false} />

                            <View>
                                <FlotingInput
                                    label="Enter Trans Pin"
                                    value={pin}
                                    onChangeTextCallback={setPin}
                                    inputstyle={{ fontSize: 22 }}
                                    keyboardType="number-pad"
                                    secureTextEntry={secureEntry}
                                />
                                {pin.length >= 4 && (
                                    <View style={styles.righticon}>
                                        <TouchableOpacity onPressIn={() => setSecureEntry(false)} onPressOut={() => setSecureEntry(true)}>
                                            <ShowEye color1="green" color2="red" />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </>
                    )}

                    {isLoading && <ShowLoader />}

                    <DynamicButton title={buttonLabel} onPress={onMainButtonPress} />
                </View>

                {/* OTP Modal */}
                <OTPModal
                    setShowOtpModal={setOtpModalVisible}
                    disabled={mobileOtp.length !== 4}
                    showOtpModal={otpModalVisible}
                    setMobileOtp={setMobileOtp}
                    setEmailOtp={null}
                    inputCount={4}
                    verifyOtp={handleOtp}
                />

                {/* Bottom Sheet: Retailer / Payment Mode */}
                <BottomSheet animationType="none" isVisible={activeSheet === 'retailer' || activeSheet === 'paymentMode'}>
                    <View style={styles.bottomsheetview}>
                        <SheetHeader
                            title={activeSheet === 'paymentMode' ? 'Select Payment Mode' : 'Select Retailer'}
                            onClose={closeSheet}
                        />
                        <TextInput
                            placeholder={activeSheet !== 'paymentMode' ? 'Search by Name / Firm / Mobile...' : 'Search...'}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            style={styles.searchBar}
                            placeholderTextColor={colors.black75}
                            cursorColor={colors.black}
                        />
                        {renderRetailerOrModeList()}
                    </View>
                </BottomSheet>

                {/* Bottom Sheet: Bank / Wallet */}
                <BottomSheet animationType="none" isVisible={activeSheet === 'bankWallet'}>
                    <View style={styles.bottomsheetview}>
                        <SheetHeader
                            title={paymentMode === 'Wallet' ? 'Select Distributor Wallet' : 'Select Distributor Bank'}
                            onClose={closeSheet}
                        />
                        <TextInput
                            placeholder="Search..."
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            style={styles.searchBar}
                            placeholderTextColor={colors.black75}
                            cursorColor={colors.black}
                        />
                        {renderBankWalletList()}
                    </View>
                </BottomSheet>

                {/* Bottom Sheet: Payment Type */}
                <BottomSheet animationType="none" isVisible={activeSheet === 'paymentType'}>
                    <View style={styles.bottomsheetview}>
                        <SheetHeader title="Select Payment Type" onClose={closeSheet} />
                        <TextInput
                            placeholder="Search..."
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            style={styles.searchBar}
                            placeholderTextColor={colors.black75}
                            cursorColor={colors.black}
                        />
                        {renderPaymentTypeList()}
                    </View>
                </BottomSheet>
            </KeyboardAwareScrollView>
        </View>
    );
};

// ─── Sub-component: Sheet Header ──────────────────────────────────────────────

const SheetHeader = React.memo(({ title, onClose }: { title: string; onClose: () => void }) => (
    <View style={[styles.StateTitle, { backgroundColor: '#A870B7' }]}>
        <View style={styles.titleview}>
            <Text style={styles.stateTitletext}>{title}</Text>
        </View>
        <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
            <ClosseModalSvg2 />
        </TouchableOpacity>
    </View>
));

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: 'white' },
    scrollStyle: { flex: 1 },
    scrollContent: { flexGrow: 1, paddingBottom: 20 },
    container: {
        flex: 1,
        padding: 10,
        backgroundColor: '#fff',
    },
    righticon: {
        position: 'absolute',
        right: wScale(12),
        top: 0,
        height: '85%',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingRight: wScale(12),
    },
    operatornametext: {
        textTransform: 'capitalize',
        fontSize: wScale(15),
        color: '#000',
        flex: 1,
        borderBottomColor: '#000',
        borderBottomWidth: wScale(0.5),
        paddingVertical: hScale(15),
        marginHorizontal: wScale(10),
    },
    bottomsheetview: {
        backgroundColor: '#fff',
        height: SCREEN_HEIGHT / 1.3,
        borderTopLeftRadius: hScale(15),
        borderTopRightRadius: hScale(15),
    },
    StateTitle: {
        paddingVertical: hScale(10),
        borderTopLeftRadius: hScale(15),
        borderTopRightRadius: hScale(15),
        justifyContent: 'space-between',
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: wScale(10),
        marginBottom: hScale(10),
    },
    stateTitletext: {
        fontSize: wScale(22),
        color: '#000',
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    titleview: {
        flex: 1,
        alignItems: 'center',
    },
    searchBar: {
        borderColor: 'gray',
        borderWidth: wScale(1),
        paddingHorizontal: wScale(15),
        marginHorizontal: wScale(10),
        marginBottom: hScale(10),
        borderRadius: 5,
        color: colors.black75,
        fontSize: wScale(16),
    },
    operatorview: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        paddingHorizontal: wScale(10),
    },
});

export default FundTransferRetailer;