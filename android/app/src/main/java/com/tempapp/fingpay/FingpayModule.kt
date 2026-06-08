package com.aasha

import android.app.Activity
import android.content.Intent
import com.facebook.react.bridge.*

class FingpayModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "FingpaySDK"

    companion object {
        const val REQUEST_CODE = 1234
        var pendingPromise: Promise? = null
    }

    @ReactMethod
    fun startCashWithdrawal(params: ReadableMap, promise: Promise) {
        val activity = currentActivity ?: run {
            promise.reject("ERROR", "Activity not found")
            return
        }

        pendingPromise = promise

        val intent = Intent()
        intent.setClassName(
          activity,
          "com.tapits.fingpayupicashwithdrawal.LoginScreenUpi"
         )
        intent.putExtra("MERCHANT_ID",     params.getString("merchantId") ?: "")
        intent.putExtra("SECRET_KEY",      params.getString("secretKey") ?: "")
        intent.putExtra("SUPER_MERCHANTID",params.getString("superMerchantId") ?: "")
        intent.putExtra("AMOUNT",          params.getString("amount") ?: "")
        intent.putExtra("LATITUDE",        params.getDouble("latitude"))
        intent.putExtra("LONGITUDE",       params.getDouble("longitude"))
        intent.putExtra("TXN_ID",          params.getString("txnId") ?: "")
        intent.putExtra("READ_ONLY_BUTTON",params.getBoolean("readOnly"))
        intent.putExtra("EDITABLE_BUTTON", params.getBoolean("editable"))
        intent.putExtra("EMPTY_BUTTON",    params.getBoolean("emptyButton"))

        activity.startActivityForResult(intent, REQUEST_CODE)
    }
}   