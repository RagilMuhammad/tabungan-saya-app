import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Modal,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_TRANSAKSI = '@tabungan_saya_transaksi';
const STORAGE_TARGET = '@tabungan_saya_target';

export default function App() {
  const [transaksi, setTransaksi] = useState([]);
  const [target, setTarget] = useState({
    nama: 'Target Celengan Utama',
    nominal: 1000000,
  });
  const [memuat, setMemuat] = useState(true);

  // State Input Tabungan
  const [nominalInput, setNominalInput] = useState('');
  const [catatanInput, setCatatanInput] = useState('');
  const [jenisTransaksi, setJenisTransaksi] = useState('masuk'); // 'masuk' atau 'keluar'

  // State Modal Edit Target
  const [modalTargetBuka, setModalTargetBuka] = useState(false);
  const [namaTargetBaru, setNamaTargetBaru] = useState('');
  const [nominalTargetBaru, setNominalTargetBaru] = useState('');

  // 1. MUAT DATA TABUNGAN DARI MEMORI HP
  useEffect(() => {
    const muatData = async () => {
      try {
        const savedTrx = await AsyncStorage.getItem(STORAGE_TRANSAKSI);
        const savedTarget = await AsyncStorage.getItem(STORAGE_TARGET);

        if (savedTrx) setTransaksi(JSON.parse(savedTrx));
        if (savedTarget) setTarget(JSON.parse(savedTarget));
      } catch (e) {
        console.log('Gagal memuat data:', e);
      } finally {
        setMemuat(false);
      }
    };
    muatData();
  }, []);

  // Format angka ke Rupiah (Contoh: 50000 -> Rp 50.000)
  const formatRupiah = (angka) => {
    const nilai = Number(angka) || 0;
    return 'Rp ' + nilai.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  // Hitung Total Saldo Otomatis dari seluruh riwayat
  const totalSaldo = transaksi.reduce((total, item) => {
    return item.jenis === 'masuk' ? total + item.nominal : total - item.nominal;
  }, 0);

  // Hitung Persentase Target
  const persentaseTarget =
    target.nominal > 0
      ? Math.min(100, Math.max(0, Math.round((totalSaldo / target.nominal) * 100)))
      : 0;

  // Simpan riwayat baru ke AsyncStorage
  const simpanTransaksiLokal = async (listBaru) => {
    setTransaksi(listBaru);
    try {
      await AsyncStorage.setItem(STORAGE_TRANSAKSI, JSON.stringify(listBaru));
    } catch (e) {
      console.log('Gagal menyimpan:', e);
    }
  };

  // Tambah atau Tarik Uang Celengan
  const handleCatatTabungan = async (nominalCepat = null) => {
    const angkaBersih =
      nominalCepat !== null
        ? nominalCepat
        : parseInt(nominalInput.replace(/[^0-9]/g, ''), 10);

    if (!angkaBersih || angkaBersih <= 0) {
      alert('Masukkan nominal uang terlebih dahulu!');
      return;
    }

    if (jenisTransaksi === 'keluar' && angkaBersih > totalSaldo) {
      alert('Saldo di celengan tidak cukup untuk diambil sebesar itu!');
      return;
    }

    const sekarang = new Date();
    const tanggalStr = sekarang.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const jamStr = sekarang.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const itemBaru = {
      id: Date.now().toString(),
      jenis: jenisTransaksi,
      nominal: angkaBersih,
      catatan:
        catatanInput.trim() ||
        (jenisTransaksi === 'masuk' ? 'Nabung ke celengan' : 'Ambil dari celengan'),
      waktu: `${tanggalStr} • ${jamStr}`,
    };

    const listTerbaru = [itemBaru, ...transaksi];
    await simpanTransaksiLokal(listTerbaru);

    if (nominalCepat === null) {
      setNominalInput('');
      setCatatanInput('');
    }
  };

  // Hapus satu riwayat transaksi
  const handleHapusItem = (idHapus) => {
    if (Platform.OS === 'web') {
      const sisa = transaksi.filter((item) => item.id !== idHapus);
      simpanTransaksiLokal(sisa);
      return;
    }

    Alert.alert(
      'Hapus Catatan?',
      'Saldo celengan akan otomatis disesuaikan kembali.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            const sisa = transaksi.filter((item) => item.id !== idHapus);
            simpanTransaksiLokal(sisa);
          },
        },
      ]
    );
  };

  // Simpan Target Baru
  const handleSimpanTarget = async () => {
    const nominalBersih = parseInt(nominalTargetBaru.replace(/[^0-9]/g, ''), 10);
    if (!namaTargetBaru.trim() || !nominalBersih || nominalBersih <= 0) {
      alert('Isi nama tujuan dan nominal target dengan benar!');
      return;
    }

    const targetBaru = {
      nama: namaTargetBaru.trim(),
      nominal: nominalBersih,
    };
    setTarget(targetBaru);
    setModalTargetBuka(false);

    try {
      await AsyncStorage.setItem(STORAGE_TARGET, JSON.stringify(targetBaru));
    } catch (e) {
      console.log('Gagal simpan target:', e);
    }
  };

  if (memuat) {
    return (
      <SafeAreaView style={styles.outerBackground}>
        <ActivityIndicator size="large" color="#10B981" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.outerBackground}>
      <View style={styles.appFrame}>
        {/* HEADER APLIKASI */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>🐷 Tabungan Saya</Text>
            <Text style={styles.headerSub}>Celengan Digital Otomatis</Text>
          </View>
          <TouchableOpacity
            style={styles.btnTargetHeader}
            onPress={() => {
              setNamaTargetBaru(target.nama);
              setNominalTargetBaru(target.nominal.toString());
              setModalTargetBuka(true);
            }}
          >
            <Text style={styles.btnTargetHeaderText}>🎯 Atur Target</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={{ padding: 16, paddingBottom: 140 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* KARTU SALDO UTAMA & TARGET */}
          <View style={styles.balanceCard}>
            <View style={styles.balanceTopRow}>
              <Text style={styles.balanceLabel}>TOTAL UANG DI CELENGAN</Text>
              <View style={styles.badgeAuto}>
                <Text style={styles.badgeAutoText}>AUTO-HITUNG</Text>
              </View>
            </View>

            <Text style={styles.balanceAmount}>{formatRupiah(totalSaldo)}</Text>

            {/* Progress Bar Target */}
            <View style={styles.targetBox}>
              <View style={styles.targetHeader}>
                <Text style={styles.targetName} numberOfLines={1}>
                  🎯 {target.nama}
                </Text>
                <Text style={styles.targetPercent}>{persentaseTarget}%</Text>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${persentaseTarget}%`,
                      backgroundColor:
                        persentaseTarget >= 100 ? '#F59E0B' : '#10B981',
                    },
                  ]}
                />
              </View>

              <View style={styles.targetFooter}>
                <Text style={styles.targetSubText}>
                  Terkumpul: {formatRupiah(totalSaldo)}
                </Text>
                <Text style={styles.targetSubText}>
                  Target: {formatRupiah(target.nominal)}
                </Text>
              </View>
            </View>
          </View>

          {/* KARTU INPUT TABUNGAN */}
          <View style={styles.inputCard}>
            {/* Switch Mode: Nabung vs Ambil */}
            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  jenisTransaksi === 'masuk' && styles.modeBtnMasukActive,
                ]}
                onPress={() => setJenisTransaksi('masuk')}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    jenisTransaksi === 'masuk' && styles.modeBtnTextActive,
                  ]}
                >
                  + Masukkan Uang
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  jenisTransaksi === 'keluar' && styles.modeBtnKeluarActive,
                ]}
                onPress={() => setJenisTransaksi('keluar')}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    jenisTransaksi === 'keluar' && styles.modeBtnTextActive,
                  ]}
                >
                  - Ambil Uang
                </Text>
              </TouchableOpacity>
            </View>

            {/* Tombol Pecahan Cepat (Quick Add) */}
            {jenisTransaksi === 'masuk' && (
              <View style={styles.quickRow}>
                {[5000, 10000, 20000, 50000, 100000].map((pecahan) => (
                  <TouchableOpacity
                    key={pecahan}
                    style={styles.quickChip}
                    onPress={() => handleCatatTabungan(pecahan)}
                  >
                    <Text style={styles.quickChipText}>
                      +{pecahan / 1000}rb
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Input Nominal Manual */}
            <Text style={styles.label}>Nominal Uang (Rp)</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 25000"
              placeholderTextColor="#64748B"
              selectionColor="#10B981"
              keyboardType="numeric"
              value={nominalInput}
              onChangeText={setNominalInput}
            />

            {/* Input Catatan Opsional */}
            <Text style={styles.label}>Catatan (Opsional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Sisa uang jajan hari ini"
              placeholderTextColor="#64748B"
              selectionColor="#10B981"
              value={catatanInput}
              onChangeText={setCatatanInput}
            />

            <TouchableOpacity
              style={[
                styles.submitBtn,
                jenisTransaksi === 'keluar' && styles.submitBtnKeluar,
              ]}
              onPress={() => handleCatatTabungan(null)}
              activeOpacity={0.85}
            >
              <Text style={styles.submitBtnText}>
                {jenisTransaksi === 'masuk'
                  ? '💰 Tambah ke Celengan'
                  : '💸 Catat Pengambilan'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* RIWAYAT CATATAN CELENGAN */}
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>
              RIWAYAT CELENGAN ({transaksi.length})
            </Text>
            {transaksi.length > 0 && (
              <Text style={styles.historyHint}>Tap 🗑️ untuk hapus</Text>
            )}
          </View>

          {transaksi.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>🪙</Text>
              <Text style={styles.emptyTitle}>Celengan masih kosong</Text>
              <Text style={styles.emptySub}>
                Tekan tombol pecahan cepat (+5rb, +10rb) atau ketik nominal di atas untuk mulai menabung!
              </Text>
            </View>
          ) : (
            transaksi.map((item) => {
              const isMasuk = item.jenis === 'masuk';
              return (
                <View key={item.id} style={styles.historyCard}>
                  <View
                    style={[
                      styles.historyIconBox,
                      isMasuk ? styles.iconMasuk : styles.iconKeluar,
                    ]}
                  >
                    <Text style={styles.historyIconText}>
                      {isMasuk ? '↓' : '↑'}
                    </Text>
                  </View>

                  <View style={styles.historyInfo}>
                    <Text style={styles.historyNote}>{item.catatan}</Text>
                    <Text style={styles.historyTime}>{item.waktu}</Text>
                  </View>

                  <Text
                    style={[
                      styles.historyNominal,
                      isMasuk ? styles.textMasuk : styles.textKeluar,
                    ]}
                  >
                    {isMasuk ? '+' : '-'}
                    {formatRupiah(item.nominal)}
                  </Text>

                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleHapusItem(item.id)}
                  >
                    <Text style={{ fontSize: 15 }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* MODAL ATUR TARGET TABUNGAN */}
        <Modal visible={modalTargetBuka} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>🎯 Atur Target Celengan</Text>
              <Text style={styles.modalSub}>
                Tentukan tujuan menabungmu agar progresnya terpantau otomatis.
              </Text>

              <Text style={styles.label}>Nama Tujuan</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Beli HP Baru / Dana Darurat"
                placeholderTextColor="#64748B"
                selectionColor="#10B981"
                value={namaTargetBaru}
                onChangeText={setNamaTargetBaru}
              />

              <Text style={styles.label}>Nominal Target (Rp)</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: 2000000"
                placeholderTextColor="#64748B"
                selectionColor="#10B981"
                keyboardType="numeric"
                value={nominalTargetBaru}
                onChangeText={setNominalTargetBaru}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#334155' }]}
                  onPress={() => setModalTargetBuka(false)}
                >
                  <Text style={styles.submitBtnText}>Batal</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#10B981' }]}
                  onPress={handleSimpanTarget}
                >
                  <Text style={styles.submitBtnText}>Simpan Target</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerBackground: {
    flex: 1,
    width: '100%',
    backgroundColor: '#060A12',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#0B1120',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#1E293B',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 38 : 16,
    paddingBottom: 16,
    backgroundColor: '#111827',
    borderBottomWidth: 1,
    borderColor: '#1F2937',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  headerSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  btnTargetHeader: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  btnTargetHeaderText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },

  // KARTU SALDO
  balanceCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1F2937',
    marginBottom: 16,
  },
  balanceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  balanceLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  badgeAuto: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeAutoText: {
    color: '#38BDF8',
    fontSize: 9,
    fontWeight: '800',
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 18,
  },
  targetBox: {
    backgroundColor: '#0B1120',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  targetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  targetName: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  targetPercent: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 10,
    backgroundColor: '#1E293B',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  targetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  targetSubText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },

  // KARTU INPUT
  inputCard: {
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1F2937',
    marginBottom: 22,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#0B1120',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeBtnMasukActive: {
    backgroundColor: '#10B981',
  },
  modeBtnKeluarActive: {
    backgroundColor: '#EF4444',
  },
  modeBtnText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  quickChip: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  quickChipText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '800',
  },
  label: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginLeft: 2,
  },
  input: {
    height: 46,
    backgroundColor: '#0B1120',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    textAlignVertical: 'center',
    includeFontPadding: false,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  submitBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  submitBtnKeluar: {
    backgroundColor: '#EF4444',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  // RIWAYAT
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  historyHint: {
    color: '#64748B',
    fontSize: 11,
  },
  emptyBox: {
    backgroundColor: 'rgba(17, 24, 39, 0.6)',
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyTitle: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySub: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    padding: 13,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  historyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconMasuk: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  iconKeluar: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  historyIconText: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: 'bold',
  },
  historyInfo: {
    flex: 1,
    marginRight: 8,
  },
  historyNote: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
  },
  historyTime: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 2,
  },
  historyNominal: {
    fontSize: 14,
    fontWeight: '800',
    marginRight: 8,
  },
  textMasuk: {
    color: '#34D399',
  },
  textKeluar: {
    color: '#F87171',
  },
  deleteBtn: {
    padding: 6,
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(6, 10, 18, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#111827',
    borderRadius: 22,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  modalTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginBottom: 18,
    lineHeight: 18,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
});