import { loadFixture } from '@nomicfoundation/hardhat-network-helpers';
import { expect } from 'chai';
import { ethers } from 'hardhat';
import { deployFullSuiteFixture } from '../fixtures/deploy-full-suite.fixture';

describe('Token · ERC-FIX embedded descriptor (Pattern A)', () => {
  it('reverts reads before descriptor is set', async () => {
    const {
      suite: { token },
    } = await loadFixture(deployFullSuiteFixture);
    await expect(token.getFixDescriptor()).to.be.revertedWith('Descriptor not initialized');
    await expect(token.getFixRoot()).to.be.revertedWith('Descriptor not initialized');
  });

  it('exposes getDescriptorEngine as zero (embedded storage)', async () => {
    const {
      suite: { token },
    } = await loadFixture(deployFullSuiteFixture);
    expect(await token.getDescriptorEngine()).to.equal(ethers.constants.AddressZero);
  });

  it('owner can set descriptor, read metadata, and stream SBE chunk', async () => {
    const {
      suite: { token },
      accounts: { deployer },
    } = await loadFixture(deployFullSuiteFixture);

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
      .to.emit(token, 'FixDescriptorSet')
      .withArgs(sampleRoot, schemaHash, ptr, 15);

    const d = await token.getFixDescriptor();
    expect(d.schemaHash).to.equal(schemaHash);
    expect(d.fixRoot).to.equal(sampleRoot);
    expect(d.fixSBEPtr).to.equal(ptr);
    expect(d.fixSBELen).to.equal(15);

    expect(await token.getFixRoot()).to.equal(sampleRoot);

    const chunk = await token.getFixSBEChunk(0, 15);
    expect(ethers.utils.hexlify(chunk)).to.equal(sbeHex);
    expect(ethers.utils.hexlify(await token.getFixSBEChunk(5, 5))).to.equal('0x060708090a');
  });

  it('verifyField succeeds for single-leaf Merkle root', async () => {
    const {
      suite: { token },
      accounts: { deployer },
    } = await loadFixture(deployFullSuiteFixture);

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

    expect(
      await token.verifyField(pathCBOR, value, [], []),
    ).to.equal(true);
  });

  it('non-owner cannot set descriptor', async () => {
    const {
      suite: { token },
      accounts: { tokenAgent, deployer },
    } = await loadFixture(deployFullSuiteFixture);

    const helper = await ethers.deployContract('SSTORE2Helper', deployer);
    const ptr = await helper.callStatic.write('0x00');
    await (await helper.write('0x00')).wait();

    await expect(
      token.connect(tokenAgent).setFixDescriptor({
        schemaHash: ethers.constants.HashZero,
        fixRoot: ethers.constants.HashZero,
        fixSBEPtr: ptr,
        fixSBELen: 1,
        schemaURI: '',
      }),
    ).to.be.revertedWith('Ownable: caller is not the owner');
  });
});
