import { network } from "hardhat";

async function main() {
  const { viem } = await network.create({
    network: "arcTestnet",
  });

  console.log("Deploying Community Banner...");
  console.log("");

  const [deployer] =
    await viem.getWalletClients();

  console.log(
    "Deployer:",
    deployer.account.address
  );

  const balance =
    await viem.getPublicClient()
      .then(client =>
        client.getBalance({
          address:
            deployer.account.address,
        })
      );

  console.log(
    "Balance:",
    balance.toString()
  );

  console.log("");

  const communityBanner =
    await viem.deployContract(
      "CommunityBanner"
    );

  console.log(
    "Community Banner deployed!"
  );

  console.log("");

  console.log(
    "Contract address:"
  );

  console.log(
    communityBanner.address
  );

  console.log("");

  console.log(
    "Network: Arc Testnet"
  );

  console.log(
    "Chain ID: 5042002"
  );
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});