import fs from "fs";
import { ethers } from "ethers";

// Load smart contract build details
const contractInfoPath = new URL("../contract/contractInfo.json", import.meta.url);
const contractInfo = JSON.parse(fs.readFileSync(contractInfoPath));

if (!process.env.RPC_URL) {
  console.warn("⚠️ RPC_URL is missing in environment variables!");
}
if (!process.env.PRIVATE_KEY) {
  console.warn("⚠️ PRIVATE_KEY is missing in environment variables!");
}

// Setup blockchain provider & wallet
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:7545");
const wallet = new ethers.Wallet(
  process.env.PRIVATE_KEY || "0xf9e58870e528959aa829e5adda94f0cadd26eef3fb21c728e399d8eda7fedea2",
  provider
);
const contract = new ethers.Contract(contractInfo.address, contractInfo.abi, wallet);

console.log("🌐 Blockchain configuration loaded successfully.");

export { provider, wallet, contract };
