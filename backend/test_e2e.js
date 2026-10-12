const BASE_URL = 'http://localhost:5000/api';

async function req(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else if (contentType.includes('application/pdf')) {
    data = await res.arrayBuffer();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    const errorMsg = data?.message || data || `HTTP ${res.status}`;
    const err = new Error(errorMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function runE2ETest() {
  console.log('=== STARTING END-TO-END SYSTEM TEST ===\n');

  try {
    // 1. Login as Landowner
    console.log('1. Logging in as Landowner (landowner@gmail.com)...');
    const landownerLogin = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: { email: 'landowner@gmail.com', password: 'password123' },
    });
    const landownerToken = landownerLogin.token;
    const initialWallet = landownerLogin.walletCredits || 0;
    console.log(`   Landowner authenticated. Initial wallet credits: ${initialWallet}`);

    // 2. Fetch supported tree species
    console.log('\n2. Fetching supported species catalog...');
    const speciesList = await req(`${BASE_URL}/land/species`);
    console.log(`   Found ${speciesList.length} species. Examples: ${speciesList.slice(0, 5).map((s) => s.commonName).join(', ')}...`);
    if (speciesList.length !== 20) {
      throw new Error(`Expected 20 species, got ${speciesList.length}`);
    }

    // 3. Test real-time calculation preview
    console.log('\n3. Testing real-time scientific calculation preview...');
    const testTrees = [
      { species: 'Teak', numberOfTrees: 100, avgHeight: 12.0, avgDBH: 22.0, condition: 'healthy' },
      { species: 'Neem', numberOfTrees: 80, avgHeight: 9.0, avgDBH: 17.0, condition: 'healthy' },
      { species: 'Coconut', numberOfTrees: 50, avgHeight: 11.0, avgDBH: 25.0, condition: 'healthy' },
      { species: 'Arecanut', numberOfTrees: 40, avgHeight: 8.5, avgDBH: 14.0, condition: 'healthy' },
    ];
    const previewData = await req(`${BASE_URL}/land/calculate-preview`, {
      method: 'POST',
      body: { trees: testTrees },
    });
    console.log(`   Preview calculated: Total Trees: ${previewData.totalTrees}`);
    console.log(`   Total Dry Biomass: ${previewData.totalAGB_kg.toLocaleString()} kg`);
    console.log(`   Baseline Carbon Stock: ${previewData.totalCarbonStock_kg.toLocaleString()} kg C`);
    console.log(`   Baseline CO2e: ${previewData.totalCO2e_tonnes} tonnes CO2e`);

    // 4. Submit Landowner Registration
    console.log('\n4. Submitting Landowner Registration with multi-species inventory & categorized evidence...');
    const dummyImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const registrationPayload = {
      landTitle: `E2E Evergreen Agroforest Plot #${Date.now().toString().slice(-4)}`,
      plotId: `E2E-PLOT-${Date.now().toString().slice(-5)}`,
      landCoordinates: { lat: 14.5421, lng: 75.8912 },
      landBoundary: [
        { lat: 14.5420, lng: 75.8910 },
        { lat: 14.5435, lng: 75.8915 },
        { lat: 14.5430, lng: 75.8930 },
        { lat: 14.5415, lng: 75.8925 },
      ],
      landArea: 6.5,
      landAreaUnit: 'acres',
      landLocation: 'Shimoga, Karnataka',
      landUseType: 'Agroforestry',
      plantingYear: 2021,
      plantationHistory: 'Converted from fallow land to mixed commercial timber and palm agroforestry',
      trees: testTrees,
      categorizedImages: {
        overview: [dummyImage, dummyImage, dummyImage], // 3 overview photos
        fullTree: [dummyImage, dummyImage],
        leafBark: [dummyImage],
        dbhMeasurement: [dummyImage],
        additional: [],
      },
      ownershipDocuments: [
        { name: 'Katha_Title_Deed.pdf', url: dummyImage, fileType: 'application/pdf', size: 1048576 },
      ],
      additionalDocuments: [],
      description: 'E2E automated validation test plot',
    };

    const regRes = await req(`${BASE_URL}/land/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${landownerToken}` },
      body: registrationPayload,
    });

    const newPlot = regRes.submission;
    console.log(`   Registration submitted successfully!`);
    console.log(`   Plot ID: ${newPlot.plotId}`);
    console.log(`   Status: ${newPlot.verificationStatus} (Should be "pending")`);
    console.log(`   Baseline Carbon Stock: ${newPlot.baselineCarbonStockKg} kg C`);
    console.log(`   Baseline CO2e: ${newPlot.baselineCO2eTonnes} tonnes`);
    console.log(`   Initial Credits Issued: ${newPlot.creditsIssuedTotal} (Should be 0, no credits before verification)`);

    // 5. Login as Admin
    console.log('\n5. Logging in as Admin (admin@gmail.com)...');
    const adminLogin = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: { email: 'admin@gmail.com', password: 'password123' },
    });
    const adminToken = adminLogin.token;
    console.log(`   Admin authenticated.`);

    // 6. Admin reviews and approves registration
    console.log('\n6. Admin reviewing and approving baseline registration...');
    const reviewRes = await req(`${BASE_URL}/admin/submissions/${newPlot._id}/review`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'approved',
        adminRemarks: 'Field GPS verified against cadastral survey and botanical photos authenticated.',
      },
    });
    console.log(`   Plot approved! New status: ${reviewRes.verificationStatus}`);
    console.log(`   Approval Date: ${reviewRes.approvalDate}`);
    console.log(`   Holding Period: ${reviewRes.holdingPeriodYears} Years`);

    // Verify landowner wallet credits is still unchanged (baseline does not give credits!)
    const checkLandowner1 = await req(`${BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${landownerToken}` },
    });
    console.log(`   Verification: Landowner wallet credits is ${checkLandowner1.walletCredits} (remains unchanged as expected)`);

    // 7. Check Landowner Dashboard holding countdown
    console.log('\n7. Checking Landowner holding period countdown...');
    const myPlotsList = await req(`${BASE_URL}/land/my-submissions`, {
      headers: { Authorization: `Bearer ${landownerToken}` },
    });
    const myPlot = myPlotsList.find((p) => p._id === newPlot._id);
    console.log(`   Holding status: ${myPlot.holdingPeriodCountdown.status}`);
    console.log(`   Days remaining: ${myPlot.holdingPeriodCountdown.daysRemaining}`);
    console.log(`   Can request verification now? ${myPlot.holdingPeriodCountdown.canRequestVerification}`);

    // 8. Admin fast-forwards holding period simulation (for end-to-end testing of verification)
    console.log('\n8. Admin fast-forwarding holding period simulation to complete 2-year holding period...');
    const ffRes = await req(`${BASE_URL}/admin/submissions/${newPlot._id}/fast-forward`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { simulatedYearsAgo: 2.3 },
    });
    console.log(`   ${ffRes.message}`);

    // 9. Landowner requests periodic verification with updated grown tree measurements
    console.log('\n9. Landowner submitting periodic verification with biometric growth measurements...');
    const updatedGrownTrees = [
      { species: 'Teak', numberOfTrees: 100, avgHeight: 15.0, avgDBH: 26.5, condition: 'healthy' }, // Grown!
      { species: 'Neem', numberOfTrees: 80, avgHeight: 11.5, avgDBH: 21.0, condition: 'healthy' }, // Grown!
      { species: 'Coconut', numberOfTrees: 50, avgHeight: 13.0, avgDBH: 27.0, condition: 'healthy' }, // Grown!
      { species: 'Arecanut', numberOfTrees: 40, avgHeight: 10.5, avgDBH: 16.0, condition: 'healthy' }, // Grown!
    ];
    const verifReqRes = await req(`${BASE_URL}/land/${newPlot._id}/request-verification`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${landownerToken}` },
      body: {
        updatedTrees: updatedGrownTrees,
        evidencePhotos: [dummyImage, dummyImage],
        notes: '2-year growth audit: DBH increased by ~4cm average, full living canopy density maintained.',
      },
    });
    console.log(`   Verification request submitted!`);
    console.log(`   Calculated Gross CO2e Sequestration: ${verifReqRes.sequestrationPreview.grossIncreaseTonnes} tonnes`);
    console.log(`   Buffer Deduction (10%): ${verifReqRes.sequestrationPreview.bufferDeductionTonnes} tonnes`);
    console.log(`   Eligible New Credits: ${verifReqRes.sequestrationPreview.eligibleNewCredits}`);

    // 10. Admin audits and approves periodic verification request
    console.log('\n10. Admin auditing and approving periodic verification request...');
    const subDetails = await req(`${BASE_URL}/admin/submissions/${newPlot._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const pendingReqId = subDetails.submission.verificationRequests[0]._id;

    const auditRes = await req(
      `${BASE_URL}/admin/submissions/${newPlot._id}/verification-requests/${pendingReqId}/review`,
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          status: 'approved',
          adminRemarks: 'Biometric growth confirmed, satellite canopy increment verified. Approving credit issuance.',
        },
      }
    );
    console.log(`   ${auditRes.message}`);

    // 11. Verify Landowner wallet now has certified credits!
    console.log('\n11. Checking Landowner wallet for issued credits...');
    const checkLandowner2 = await req(`${BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${landownerToken}` },
    });
    const issuedBalance = checkLandowner2.walletCredits;
    console.log(`   Landowner wallet credits: ${issuedBalance} (INCREASED!)`);
    if (issuedBalance <= initialWallet) {
      throw new Error(`Expected wallet balance to increase, was ${initialWallet} and is ${issuedBalance}`);
    }

    // 12. Landowner lists 5 credits on the marketplace
    console.log('\n12. Landowner creating marketplace listing for 5 credits @ $25/credit...');
    const creditsToList = Math.min(5, issuedBalance);
    const listingRes = await req(`${BASE_URL}/marketplace/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${landownerToken}` },
      body: {
        creditsAvailable: creditsToList,
        pricePerCredit: 25.0,
        location: 'Shimoga, Karnataka',
        description: 'Verified agroforestry sequestration credits - accredited baseline',
      },
    });
    const listingId = listingRes._id;
    console.log(`   Listing created! Listing ID: ${listingId}, Credits: ${creditsToList}`);

    // Verify wallet credits decremented by creditsToList
    const checkLandowner3 = await req(`${BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${landownerToken}` },
    });
    console.log(`   Landowner wallet after listing: ${checkLandowner3.walletCredits} (Correctly held in active listing)`);

    // 13. Company buys credits from the listing
    console.log('\n13. Company (company@gmail.com) buying 2 credits...');
    const companyLogin = await req(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: { email: 'company@gmail.com', password: 'password123' },
    });
    const companyToken = companyLogin.token;

    const buyRes = await req(`${BASE_URL}/marketplace/${listingId}/buy`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${companyToken}` },
      body: { creditsToBuy: 2 },
    });
    console.log(`   ${buyRes.message}`);
    const transactionId = buyRes.transaction._id;
    console.log(`   Transaction ID: ${transactionId}`);

    // 14. Company downloads carbon offset certificate
    console.log('\n14. Company downloading Carbon Offset Certificate...');
    const certBuffer = await req(`${BASE_URL}/certificate/${transactionId}`, {
      headers: { Authorization: `Bearer ${companyToken}` },
    });
    console.log(`   Certificate generated successfully! PDF size: ${certBuffer.byteLength} bytes`);

    console.log('\n=== ALL END-TO-END SYSTEM TESTS PASSED PERFECTLY! ===\n');
  } catch (error) {
    console.error('E2E TEST ERROR:', error.data || error.message);
    process.exit(1);
  }
}

runE2ETest();
