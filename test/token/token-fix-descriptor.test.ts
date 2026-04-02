import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { expect } from 'chai';
import { ethers } from 'hardhat';
import { deployFullSuiteFixture } from '../fixtures/deploy-full-suite.fixture';

describe('Token · ERC-FIX delegated descriptor (Pattern B)', () => {
  async function deployLinkedHolder(
    token: { address: string },
    deployer: { address: string },
  ) {
    const holder = await ethers.deployContract('FixDescriptorHolder', [token.address], deployer);
    return holder;
  }

  it('reverts IFixDescriptor views before holder is linked', async () => {
    const {
      suite: { token },
    } = await loadFixture(deployFullSuiteFixture);
    await expect(token.getFixDescriptor()).to.be.revertedWith('ERC-FIX: no holder');
    await expect(token.getFixRoot()).to.be.revertedWith('ERC-FIX: no holder');
    expect(await token.getDescriptorEngine()).to.equal(ethers.constants.AddressZero);
  });

  it('reverts reads after holder link until descriptor is set', async () => {
    const {
      suite: { token },
      accounts: { deployer },
    } = await loadFixture(deployFullSuiteFixture);

    const holder = await deployLinkedHolder(token, deployer);
    await token.connect(deployer).setFixDescriptorHolder(holder.address);

    expect(await token.getDescriptorEngine()).to.equal(holder.address);

    await expect(token.getFixDescriptor()).to.be.revertedWith('Descriptor not initialized');
  });

  it('owner can set descriptor via holder and read SBE chunk through token', async () => {
    const {
      suite: { token },
      accounts: { deployer },
    } = await loadFixture(deployFullSuiteFixture);

    const holder = await deployLinkedHolder(token, deployer);
    await token.connect(deployer).setFixDescriptorHolder(holder.address);

    const helper = await ethers.deployContract('SSTORE2Helper', deployer);
    const sbeHex = '0x0102030405060708090a0b0c0d0e0f';
    const ptr = await helper.callStatic.write(sbeHex);
    await (await helper.write(sbeHex)).wait();

    const schemaHash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('test-dictionary'));
    const sampleRoot = ethers.utils.hexZeroPad('0x123456', 32);

    await expect(
      token.connect(deployer).setFixDescriptor({
        schemaHash,
        fixRoot: sampleRoot,
        fixSBEPtr: ptr,
        fixSBELen: 15,
        schemaURI: '',
      }),
    )
      .to.emit(holder, 'FixDescriptorSet')
      .withArgs(sampleRoot, schemaHash, ptr, 15);

    const d = await token.getFixDescriptor();
    expect(d.schemaHash).to.equal(schemaHash);
    expect(d.fixRoot).to.equal(sampleRoot);
    expect(d.fixSBEPtr).to.equal(ptr);

    expect(ethers.utils.hexlify(await token.getFixSBEChunk(0, 15))).to.equal(sbeHex);
  });

  it('verifyField succeeds for single-leaf Merkle root', async () => {
    const {
      suite: { token },
      accounts: { deployer },
    } = await loadFixture(deployFullSuiteFixture);

    const holder = await deployLinkedHolder(token, deployer);
    await token.connect(deployer).setFixDescriptorHolder(holder.address);

    const helper = await ethers.deployContract('SSTORE2Helper', deployer);
    const sbeHex = '0xa201';
    const ptr = await helper.callStatic.write(sbeHex);
    await (await helper.write(sbeHex)).wait();

    const pathCBOR = '0x01';
    const value = '0x37';
    const packed = ethers.utils.solidityPack(
      ['bytes', 'string', 'bytes'],
      [ethers.utils.arrayify(pathCBOR), '=', ethers.utils.arrayify(value)],
    );
    const leafRoot = ethers.utils.keccak256(packed);

    await token.connect(deployer).setFixDescriptor({
      schemaHash: ethers.constants.HashZero,
      fixRoot: leafRoot,
      fixSBEPtr: ptr,
      fixSBELen: 2,
      schemaURI: '',
    });

    expect(await token.verifyField(pathCBOR, value, [], [])).to.equal(true);
  });

  it('rejects holder bound to another token address', async () => {
    const {
      suite: { token },
      accounts: { deployer, aliceWallet },
    } = await loadFixture(deployFullSuiteFixture);

    const wrongHolder = await ethers.deployContract('FixDescriptorHolder', [aliceWallet.address], deployer);
    await expect(token.connect(deployer).setFixDescriptorHolder(wrongHolder.address)).to.be.revertedWith(
      'ERC-FIX: wrong asset',
    );
  });
});
