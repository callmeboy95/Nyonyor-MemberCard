import { useRouter } from "expo-router"; 
import { X, Star, ArrowRight, Lock } from "lucide-react-native";
import { useState, useContext, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  Image
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { formatPoin, toPoin } from "../../lib/format";
import { REWARDS } from "../../lib/rewards";
import { supabase } from "../../lib/supabase";
import { TIERS } from "../../lib/tiers";
import AppHeader from "../../components/AppHeader";
import LoyaltyBubbleBackground from "../../components/LoyaltyBubbleBackground";
import { NotifContext } from "../../components/NotifContext"; 

function claimedTierSet(tierTerklaim) {
  return new Set(
    (Array.isArray(tierTerklaim) ? tierTerklaim : []).map((t) =>
      String(t).toLowerCase(),
    ),
  );
}

function resolveTierInfo(totalPoin, claimedTiers) {
  const sortedTiers = [...TIERS].sort((a, b) => a.target - b.target);
  let nextTier = sortedTiers.find((tier) => totalPoin < tier.target);
  
  let isDone = false;
  if (!nextTier) {
    const allClaimed = sortedTiers.every((tier) => claimedTiers.has(tier.key));
    if (allClaimed) {
      isDone = true;
    }
    nextTier = sortedTiers[sortedTiers.length - 1]; 
  }
  
  const progress = nextTier.target > 0 ? Math.min(totalPoin / nextTier.target, 1) : 0;
  const pointsToGo = nextTier.target - totalPoin > 0 ? nextTier.target - totalPoin : 0;
  
  return { done: isDone, nextTier, progress, pointsToGo };
}

export default function TukarHadiahScreen() {
  const router = useRouter();
  
  const { profile } = useContext(NotifContext) || { profile: null };
  const [ramadhanActive, setRamadhanActive] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  
  const hasLoadedRamadhan = useRef(false);

  useEffect(() => {
    const fetchRamadhan = async () => {
      if (hasLoadedRamadhan.current) return;
      try {
        const { data } = await supabase
          .from("pengaturan")
          .select("periode_ramadhan_aktif")
          .eq("id", 1)
          .single();
        setRamadhanActive(Boolean(data?.periode_ramadhan_aktif));
        hasLoadedRamadhan.current = true;
      } catch (e) {
        console.log("Gagal cek ramadhan", e);
      }
    };
    fetchRamadhan();
  }, []);

  const poin = toPoin(profile?.poin);
  const totalPoin = toPoin(profile?.total_poin);
  
  const claimedTiers = claimedTierSet(profile?.tier_terklaim);
  const tierInfo = resolveTierInfo(totalPoin, claimedTiers); 

  function klaimHadiahPoin(reward) {
    router.push({
      pathname: "/(tabs)/klaim-qr",
      params: {
        tipe: "hadiah",
        rewardKey: reward.key,
        nama: reward.nama,
        poin: String(reward.poin),
      },
    });
  }

  function klaimTier(tier) {
    setModalVisible(false);
    router.push({
      pathname: "/(tabs)/klaim-qr",
      params: { tipe: "tier", tierKey: tier.key, nama: tier.label },
    });
  }

  return (
    <View style={styles.root}>
    <LoyaltyBubbleBackground bubbleCount={35} particleCount={25} sparkleCount={15} />
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* --- MODAL POP-UP HADIAH TIER --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        statusBarTranslucent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Daftar Hadiah Tier</Text>
              <Pressable 
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <X size={24} color="#8A5A45" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalTierList}>
                {TIERS.map((tier) => {
                  const sudahKlaim = claimedTiers.has(tier.key);
                  const cukup = totalPoin >= tier.target;
                  const perluRamadhan = tier.key === "gold" && !ramadhanActive;
                  const bisaKlaim = cukup && !sudahKlaim && !perluRamadhan;

                  let tierImage = null;
                  let tierCustomStyle = {};

                  if (tier.key === 'silver') {
                    tierImage = require("../../assets/images/1pcs_Seblak_Paket_+_1pcs_Boba_drink_Strawberry.jpeg");
                    tierCustomStyle = { bottom: 0, height: 145 }; 
                  } else if (tier.key === 'platinum') {
                    tierImage = require("../../assets/images/2pcs_Seblak_Paket_10k_+_1pcs_Drink_Boba_Strawberry.jpeg");
                    tierCustomStyle = { bottom: 0, height: 145 }; 
                  } else if (tier.key === 'gold') {
                    tierImage = require("../../assets/images/Tunjangan_hari_raya_Idul_fitri.jpeg");
                    tierCustomStyle = { bottom: 0, height: 145 }; 
                  }

                  return (
                    <View key={tier.key} style={styles.tierRewardCard}>
                      {tierImage && (
                        <View style={styles.tierRewardImageContainer}>
                          <Image source={tierImage} style={[styles.tierRewardImage, tierCustomStyle]} />
                        </View>
                      )}

                      <View style={[styles.tierRewardContent, !tierImage && { paddingLeft: 0, minHeight: 'auto' }]}>
                        <View style={styles.tierRewardHeader}>
                          <Text style={styles.tierRewardName}>{tier.label}</Text>
                          {perluRamadhan && !sudahKlaim && (
                            <View style={styles.comingSoonBadge}>
                              <Text style={styles.comingSoonText}>Ramadhan</Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.tierRewardSyarat}>
                          Syarat: {tier.target} poin
                        </Text>
                        <Text style={styles.tierRewardHadiah} numberOfLines={3}>
                          {tier.hadiah}
                        </Text>

                        <Pressable
                          style={({ pressed }) => [
                            styles.claimTierBtn,
                            !bisaKlaim && styles.claimTierBtnDisabled,
                            pressed && bisaKlaim && styles.claimTierBtnPressed,
                          ]}
                          onPress={() => klaimTier(tier)}
                          disabled={!bisaKlaim}
                        >
                          <Text
                            style={[
                              styles.claimTierBtnText,
                              !bisaKlaim && styles.claimTierBtnTextDisabled,
                            ]}
                          >
                            {sudahKlaim
                              ? "Sudah diklaim"
                              : !cukup
                                ? "Poin kurang"
                                : perluRamadhan
                                  ? "Tunggu Ramadhan"
                                  : "Klaim Sekarang"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* FIX BRANDING HEADER */}
      <AppHeader title="Seblak NyoNyor Since 2020" />

      {!profile ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#800000" />
          <Text style={styles.loadingText}>Memuat poinmu…</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Pressable 
            onPress={() => setModalVisible(true)}
            style={({ pressed }) => [
              styles.balancePressable,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }
            ]}
          >
            <LinearGradient
              colors={["#B31212", "#800000", "#4A0000"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.balanceCard}
            >
              <View style={styles.glassyOverlay} />

              <View style={styles.balanceContentWrapper}>
                <View style={styles.balanceTopRow}>
                  <View>
                    <Text style={styles.balanceLabel}>MY POINT</Text>
                    <Text style={styles.balanceValue}>{formatPoin(poin)}</Text>
                  </View>
                  <View style={styles.balanceIconRing}>
                    <Star size={18} color="#FFD700" fill="#FFD700" />
                  </View>
                </View>

                <View style={styles.balanceBottomRow}>
                  <View style={styles.progressTextRow}>
                    <Text style={styles.progressLabel}>
                      {tierInfo.done ? "Max Tier Reached 🌟" : `Menuju ${tierInfo.nextTier.label}`}
                    </Text>
                    <Text style={styles.progressValue}>
                      {tierInfo.done ? "0 points to go" : `${formatPoin(tierInfo.pointsToGo)} points to go`}
                    </Text>
                  </View>
                  
                  <View style={styles.progressBarBg}>
                    <View 
                      style={[
                        styles.progressBarFill,
                        { width: `${Math.round(tierInfo.progress * 100)}%` }
                      ]} 
                    />
                  </View>
                </View>
              </View>
            </LinearGradient>
          </Pressable>

          <Text style={styles.sectionTitle}>Tukar Hadiah</Text>
          
          {REWARDS.map((reward) => {
            const cukup = poin >= reward.poin;
            const defaultImage = `https://ui-avatars.com/api/?name=${reward.nama}&background=random&size=400`;
            const imageSource = reward.image ? (typeof reward.image === 'string' ? { uri: reward.image } : reward.image) : { uri: defaultImage };

            let customImgStyle = {};
            if (reward.key === 'boba_strawberry') {
              customImgStyle = { bottom: -15, height: 175 }; 
            } else if (reward.key === 'paket_seblak_es_teh') {
              customImgStyle = { bottom: 0, height: 155 }; 
            }

            return (
              <View key={reward.nama} style={styles.rewardCard}>
                
                <View style={styles.rewardImageContainer}>
                  <Image source={imageSource} style={[styles.rewardImage, customImgStyle]} />
                  <View style={styles.pointsBadge}>
                    <Star size={12} color="#FFD700" fill="#FFD700" />
                    <Text style={styles.pointsBadgeText}>{formatPoin(reward.poin)}</Text>
                  </View>
                </View>

                <View style={styles.rewardContent}>
                  <View>
                    <Text style={styles.rewardName} numberOfLines={2}>{reward.nama}</Text>
                    <Text style={styles.rewardDesc} numberOfLines={2}>
                      Tukarkan {formatPoin(reward.poin)} poinmu untuk menikmati hidangan lezat ini.
                    </Text>
                  </View>
                  
                  <Pressable
                    style={({ pressed }) => [
                      styles.redeemButton,
                      !cukup && styles.redeemButtonDisabled,
                      pressed && cukup && styles.redeemButtonPressed,
                    ]}
                    onPress={() => klaimHadiahPoin(reward)}
                    disabled={!cukup}
                  >
                    {!cukup ? (
                      <>
                        <Lock size={14} color="#8A7B6F" />
                        <Text style={styles.redeemButtonTextDisabled}>POIN KURANG</Text>
                      </>
                    ) : (
                      <>
                        <Text style={styles.redeemButtonText}>KLAIM</Text>
                        <ArrowRight size={16} color="#FFFFFF" />
                      </>
                    )}
                  </Pressable>
                </View>

              </View>
            );
          })}

          <Text style={styles.footerNote}>
            Klaim hadiah & tier diproses oleh kasir yang scan QR-mu. Cukup
            tunjukkan QR Code Saya saat di kasir.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#1A0000" },
  safe: { flex: 1, backgroundColor: "transparent" },

  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24 },
  loadingText: { color: "rgba(255,200,180,0.8)", fontSize: 14, fontWeight: "600", marginTop: 12 },
  errorText: { color: "#B33F2C", fontSize: 14, textAlign: "center" },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },

  balancePressable: { marginBottom: 28 },
  balanceCard: { borderRadius: 18, overflow: "hidden", position: "relative", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.2)", shadowColor: "#800000", shadowOpacity: 0.35, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  glassyOverlay: { position: "absolute", top: -60, right: -40, width: 200, height: 250, backgroundColor: "rgba(255, 255, 255, 0.08)", transform: [{ rotate: "35deg" }] },
  balanceContentWrapper: { padding: 22, zIndex: 2 },
  balanceTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  balanceLabel: { color: "#FFBABA", fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginBottom: 4 },
  balanceValue: { color: "#FFD700", fontSize: 36, fontWeight: "900", letterSpacing: -0.5 },
  balanceIconRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "rgba(255, 215, 0, 0.8)", backgroundColor: "rgba(255, 255, 255, 0.1)", alignItems: "center", justifyContent: "center" },
  balanceBottomRow: { width: "100%" },
  progressTextRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  progressLabel: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  progressValue: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  progressBarBg: { height: 8, backgroundColor: "rgba(0, 0, 0, 0.25)", borderRadius: 999, overflow: "hidden" },
  progressBarFill: { height: "100%", backgroundColor: "#FFD700", borderRadius: 999 },

  sectionTitle: { fontSize: 18, fontWeight: "900", color: "#FFFFFF", marginBottom: 16, textShadowColor: 'rgba(255,80,80,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },

  rewardCard: {
    backgroundColor: "rgba(60,0,0,0.75)",
    borderRadius: 20,
    marginBottom: 16,
    padding: 12,
    flexDirection: "row", 
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,80,80,0.2)",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  rewardImageContainer: {
    width: 120, 
    height: 120, 
    borderRadius: 14,
    backgroundColor: "rgba(80,0,0,0.5)",
    position: "relative",
    overflow: "hidden", 
  },
  rewardImage: { width: "100%", height: 170, position: "absolute", bottom: 0, resizeMode: "cover" },
  pointsBadge: { position: "absolute", top: 6, left: 6, backgroundColor: "rgba(255, 255, 255, 0.95)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexDirection: "row", alignItems: "center", gap: 4, zIndex: 10 },
  pointsBadgeText: { fontSize: 11, fontWeight: "900", color: "#1A1A1A" },
  rewardContent: { flex: 1, paddingLeft: 14, justifyContent: "space-between", minHeight: 120 },
  rewardName: { fontSize: 15, fontWeight: "900", color: "#FFFFFF", marginBottom: 4, lineHeight: 20 },
  rewardDesc: { fontSize: 12, color: "rgba(255,200,180,0.75)", lineHeight: 18, marginBottom: 10 },
  redeemButton: { backgroundColor: "#800000", borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, width: "100%" },
  redeemButtonPressed: { backgroundColor: "#5A0000" },
  redeemButtonDisabled: { backgroundColor: "#EBE5DF" },
  redeemButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  redeemButtonTextDisabled: { color: "#8A7B6F", fontSize: 12, fontWeight: "800" },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(26, 26, 26, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FAF4EA', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1A1A1A' },
  closeButton: { padding: 6, backgroundColor: '#EBE5DF', borderRadius: 20 },
  modalTierList: { gap: 12 },

  tierRewardCard: { 
    backgroundColor: "#FFFFFF", 
    borderRadius: 18, 
    padding: 12, 
    flexDirection: "row", 
    alignItems: "center",
    borderWidth: 1, 
    borderColor: "#EBE5DF" 
  },
  tierRewardImageContainer: {
    width: 100, 
    height: 110, 
    borderRadius: 12,
    backgroundColor: "#F2EBE1",
    position: "relative",
    overflow: "hidden", 
  },
  tierRewardImage: {
    width: "100%",
    position: "absolute",
    resizeMode: "cover",
  },
  tierRewardContent: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: "space-between",
    minHeight: 110,
  },
  tierRewardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 2 },
  tierRewardName: { fontSize: 16, fontWeight: "900", color: "#1A1A1A" },
  comingSoonBadge: { backgroundColor: "#EBE5DF", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  comingSoonText: { fontSize: 10, fontWeight: "800", color: "#8A7B6F" },
  tierRewardSyarat: { fontSize: 12, color: "#8A7B6F", marginTop: 2 },
  tierRewardHadiah: { fontSize: 12, color: "#1A1A1A", fontWeight: "700", marginTop: 2, marginBottom: 8 },
  
  claimTierBtn: { 
    backgroundColor: "#800000", 
    borderRadius: 10, 
    paddingVertical: 10, 
    alignItems: "center", 
    justifyContent: "center" 
  },
  claimTierBtnPressed: { backgroundColor: "#5A0000" },
  claimTierBtnDisabled: { backgroundColor: "#EBE5DF" },
  claimTierBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  claimTierBtnTextDisabled: { color: "#8A7B6F", fontSize: 12, fontWeight: "800" },

  footerNote: { fontSize: 13, color: "rgba(255,200,180,0.65)", textAlign: "center", lineHeight: 19, marginTop: 24, paddingHorizontal: 8 },
});