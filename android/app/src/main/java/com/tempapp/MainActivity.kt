package com.aasha

import android.Manifest
import android.app.Activity
import android.content.Intent                         // ← add kiya
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.bridge.Arguments             // ← add kiya
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

    override fun getMainComponentName(): String = "aasha"

    // ✅ getPackages() NAHI hai yahan

    override fun createReactActivityDelegate(): ReactActivityDelegate =
        DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode == FingpayModule.REQUEST_CODE) {
            val promise = FingpayModule.pendingPromise ?: return

            if (resultCode == Activity.RESULT_OK && data != null) {
                val map = Arguments.createMap()
                map.putString("message",   data.getStringExtra("MESSAGE") ?: "")
                map.putBoolean("status",   data.getBooleanExtra("TRANS_STATUS", false))
                map.putString("txnId",     data.getStringExtra("TXN_ID") ?: "")
                map.putString("timestamp", data.getStringExtra("TRANS_TIMESTAMP") ?: "")
                promise.resolve(map)
            } else {
                promise.reject("CANCELLED", "Transaction cancelled")
            }

            FingpayModule.pendingPromise = null
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)

        when (requestCode) {
            1001 -> {
                val granted = grantResults.isNotEmpty() && 
                              grantResults[0] == PackageManager.PERMISSION_GRANTED
                if (granted) {
                    Toast.makeText(this, "Contacts ✅", Toast.LENGTH_SHORT).show()
                } else {
                    Toast.makeText(this, "Contacts ❌", Toast.LENGTH_LONG).show()
                }
            }
            1002 -> {
                val allGranted = grantResults.all { it == PackageManager.PERMISSION_GRANTED }
                if (allGranted) {
                    Toast.makeText(this, "Location ✅", Toast.LENGTH_SHORT).show()
                } else {
                    Toast.makeText(this, "Location ❌", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    companion object {
        @JvmStatic
        fun hasContactsPermission(activity: Activity): Boolean {
            return ContextCompat.checkSelfPermission(
                activity,
                Manifest.permission.READ_CONTACTS
            ) == PackageManager.PERMISSION_GRANTED
        }

        @JvmStatic
        fun requestContacts(activity: Activity) {
            if (!hasContactsPermission(activity)) {
                ActivityCompat.requestPermissions(
                    activity,
                    arrayOf(Manifest.permission.READ_CONTACTS),
                    1001
                )
            }
        }

        @JvmStatic
        fun hasLocationPermission(activity: Activity): Boolean {
            return ContextCompat.checkSelfPermission(
                activity,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
        }

        @JvmStatic
        fun requestLocation(activity: Activity) {
            val permissions = arrayOf(
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            )
            ActivityCompat.requestPermissions(activity, permissions, 1002)
        }
    }
}