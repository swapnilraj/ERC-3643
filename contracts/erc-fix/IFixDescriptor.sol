// SPDX-License-Identifier: MIT
pragma solidity 0.8.17;

/**
 * @title IFixDescriptor
 * @notice Standard interface for assets with embedded FIX descriptors (FixDescriptorKit / erc-fix.com)
 * @dev Vendored from @fixdescriptorkit/contracts; pragma aligned with T-REX 0.8.17
 */
interface IFixDescriptor {
    struct FixDescriptor {
        bytes32 schemaHash;
        bytes32 fixRoot;
        address fixSBEPtr;
        uint32 fixSBELen;
        string schemaURI;
    }

    event FixDescriptorSet(
        bytes32 indexed fixRoot,
        bytes32 indexed schemaHash,
        address fixSBEPtr,
        uint32 fixSBELen
    );

    event FixDescriptorUpdated(
        bytes32 indexed oldRoot,
        bytes32 indexed newRoot,
        address newPtr
    );

    function getFixDescriptor() external view returns (FixDescriptor memory descriptor);

    function getFixRoot() external view returns (bytes32 root);

    function verifyField(
        bytes calldata pathCBOR,
        bytes calldata value,
        bytes32[] calldata proof,
        bool[] calldata directions
    ) external view returns (bool valid);

    /// @notice Optional: address(0) when descriptor state lives in the token; non-zero when delegated
    function getDescriptorEngine() external view returns (address engine);
}
